// Fingers, mouse and wheel on the map in a browser. One small piece of arithmetic does it all: the
// spot of the park under the middle of your fingers stays under them. Adding or lifting a finger
// only starts a new measurement, so the map never jumps.
import { useEffect, useRef, type ComponentRef } from 'react';
import { View } from 'react-native';
import { cancelAnimation } from 'react-native-reanimated';

import type { HandsProps } from '@/components/map/hands';
import { clampView } from '@/components/map/view';

const now = () => performance.now();

export function Hands({ live, fly, width, height, style, onDrag, onSettle, hit, children }: HandsProps) {
  const box = useRef<ComponentRef<typeof View>>(null);
  const calls = useRef({ onDrag, onSettle });
  useEffect(() => {
    calls.current = { onDrag, onSettle };
  });
  const { cx, cy, s } = live;

  useEffect(() => {
    const element = box.current as unknown as HTMLElement;
    element.style.touchAction = 'none';
    element.style.userSelect = 'none';
    element.style.setProperty('-webkit-user-select', 'none');
    element.style.setProperty('-webkit-touch-callout', 'none');
    const fingers = new Map<number, { x: number; y: number }>();
    let edge = element.getBoundingClientRect();
    let last = { x: 0, y: 0, wide: 0 };
    let from = { x: 0, y: 0 };
    let moving = false;
    let trace: { x: number; y: number; at: number }[] = [];
    let frame = 0;
    let quietUntil = 0;
    let tap = { x: 0, y: 0, at: 0 };
    let wheelTimer: ReturnType<typeof setTimeout>;

    const measure = () => {
      const all = [...fingers.values()];
      const x = all.reduce((sum, one) => sum + one.x, 0) / all.length;
      const y = all.reduce((sum, one) => sum + one.y, 0) / all.length;
      const wide = all.length > 1 ? Math.hypot(all[0].x - all[1].x, all[0].y - all[1].y) : 0;
      return { x, y, wide };
    };
    // Moves what was under `a` to `b`, and grows around it.
    const shift = (a: { x: number; y: number }, b: { x: number; y: number }, grow: number) => {
      const old = s.get();
      const next = clampView({ cx: 0, cy: 0, s: old * grow }, width, height).s;
      const view = clampView(
        {
          s: next,
          cx: cx.get() + (a.x - width / 2) / old - (b.x - width / 2) / next,
          cy: cy.get() + (a.y - height / 2) / old - (b.y - height / 2) / next,
        },
        width,
        height,
      );
      cx.set(view.cx);
      cy.set(view.cy);
      s.set(view.s);
    };
    const stop = () => {
      cancelAnimationFrame(frame);
      cancelAnimation(fly);
    };
    // A soft zoom that ends gently, around one spot.
    const zoomTo = (at: { x: number; y: number }, grow: number) => {
      stop();
      const start = now();
      let done = 0;
      const step = () => {
        const part = Math.min(1, (now() - start) / 260);
        const eased = 1 - (1 - part) ** 3;
        shift(at, at, grow ** (eased - done));
        done = eased;
        if (part < 1) frame = requestAnimationFrame(step);
        else calls.current.onSettle();
      };
      step();
    };

    const down = (event: PointerEvent) => {
      if (event.pointerType === 'mouse' && event.button !== 0) return;
      if (!fingers.size) {
        edge = element.getBoundingClientRect();
        moving = false;
        trace = [];
        from = { x: event.clientX - edge.left, y: event.clientY - edge.top };
      }
      stop();
      fingers.set(event.pointerId, { x: event.clientX - edge.left, y: event.clientY - edge.top });
      last = measure();
    };
    const move = (event: PointerEvent) => {
      const finger = fingers.get(event.pointerId);
      if (!finger) return;
      finger.x = event.clientX - edge.left;
      finger.y = event.clientY - edge.top;
      const next = measure();
      if (!moving) {
        if (fingers.size < 2 && Math.hypot(next.x - from.x, next.y - from.y) < 6) return;
        moving = true;
        last = fingers.size < 2 ? next : last;
        // From here on the fingers belong to the map, also when they leave it.
        for (const id of fingers.keys())
          try {
            element.setPointerCapture(id);
          } catch {}
        calls.current.onDrag?.();
      }
      shift(last, next, last.wide > 10 && next.wide > 10 ? next.wide / last.wide : 1);
      last = next;
      const at = now();
      trace.push({ x: next.x, y: next.y, at });
      while (trace.length > 2 && at - trace[0].at > 90) trace.shift();
    };
    const up = (event: PointerEvent) => {
      if (!fingers.delete(event.pointerId)) return;
      if (fingers.size) {
        last = measure();
        trace = [];
        return;
      }
      const at = now();
      if (!moving) {
        // Two quick taps on the ground zoom in.
        const spot = { x: event.clientX - edge.left, y: event.clientY - edge.top, at };
        const free = event.type === 'pointerup' && !(hit?.current ? hit.current(spot.x, spot.y) : (event.target as HTMLElement).closest?.('[role=button]'));
        if (free && at - tap.at < 320 && Math.hypot(spot.x - tap.x, spot.y - tap.y) < 34) {
          tap = { x: 0, y: 0, at: 0 };
          zoomTo(spot, 2.2);
        } else {
          tap = free ? spot : { x: 0, y: 0, at: 0 };
          calls.current.onSettle();
        }
        return;
      }
      quietUntil = at + 60;
      // Coast to a stop, like a real map pushed across a table.
      const first = trace[0];
      const end = trace[trace.length - 1];
      const time = first && end ? end.at - first.at : 0;
      let [vx, vy] = time > 8 && at - end.at < 60 ? [(end.x - first.x) / time, (end.y - first.y) / time] : [0, 0];
      const fast = Math.hypot(vx, vy);
      if (fast > 4) [vx, vy] = [(vx / fast) * 4, (vy / fast) * 4];
      let before = at;
      const coast = () => {
        const time = Math.min(40, now() - before);
        before = now();
        shift({ x: 0, y: 0 }, { x: vx * time, y: vy * time }, 1);
        const slow = Math.exp(-time / 280);
        [vx, vy] = [vx * slow, vy * slow];
        if (Math.hypot(vx, vy) > 0.02) frame = requestAnimationFrame(coast);
        else calls.current.onSettle();
      };
      if (fast > 0.08) frame = requestAnimationFrame(coast);
      else calls.current.onSettle();
    };
    // A drag that ends on an animal must not open it.
    const click = (event: MouseEvent) => {
      const quiet = now() < quietUntil;
      if (!quiet && !(hit?.current && event.detail)) return; // from a keyboard: the button itself knows
      event.preventDefault();
      event.stopPropagation();
      if (quiet) return;
      const box = element.getBoundingClientRect();
      hit?.current?.(event.clientX - box.left, event.clientY - box.top)?.();
    };
    const wheel = (event: WheelEvent) => {
      event.preventDefault();
      stop();
      const box = element.getBoundingClientRect();
      const at = { x: event.clientX - box.left, y: event.clientY - box.top };
      const by = Math.max(-120, Math.min(120, event.deltaY * (event.deltaMode ? 16 : 1)));
      shift(at, at, Math.exp(-by * (event.ctrlKey ? 0.01 : 0.0022)));
      clearTimeout(wheelTimer);
      wheelTimer = setTimeout(() => calls.current.onSettle(), 140);
    };
    const no = (event: Event) => event.preventDefault();

    element.addEventListener('pointerdown', down);
    element.addEventListener('pointermove', move);
    element.addEventListener('pointerup', up);
    element.addEventListener('pointercancel', up);
    element.addEventListener('click', click, true);
    element.addEventListener('wheel', wheel, { passive: false });
    // Older iPhones would zoom the whole page, or drag a picture.
    element.addEventListener('gesturestart', no);
    element.addEventListener('dragstart', no);
    element.addEventListener('touchmove', no, { passive: false });
    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(wheelTimer);
      element.removeEventListener('pointerdown', down);
      element.removeEventListener('pointermove', move);
      element.removeEventListener('pointerup', up);
      element.removeEventListener('pointercancel', up);
      element.removeEventListener('click', click, true);
      element.removeEventListener('wheel', wheel);
      element.removeEventListener('gesturestart', no);
      element.removeEventListener('dragstart', no);
      element.removeEventListener('touchmove', no);
    };
  }, [width, height, cx, cy, s, fly, hit]);

  return (
    <View ref={box} style={style}>
      {children}
    </View>
  );
}
