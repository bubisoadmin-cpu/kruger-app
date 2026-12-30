// One page of the trip book on the screen of a phone.
import { memo, useId } from 'react';
import Svg, { ClipPath, Defs, G, Image, Path, Rect, Text } from 'react-native-svg';

import { cutOf, FAMILY, middleOf, SIZE, type Page } from '@/lib/book/draw';
import { keyOf, usePictures } from '@/lib/book/pictures';

export const PageView = memo(function PageView({ page: plain, size }: { page: Page; size: number }) {
  const id = useId().replace(/\W/g, '');
  const { page, map: pictures } = usePictures(plain);
  const edges = page.items.map((item) => (item.kind === 'photo' ? cutOf(item) : item.kind === 'shape' || item.kind === 'ink' ? item.inside : undefined));
  return (
    <Svg width={size} height={size} viewBox={`0 0 ${SIZE} ${SIZE}`} pointerEvents="none">
      <Defs>
        {edges.map((d, i) =>
          d ? (
            <ClipPath key={i} id={`${id}${i}`}>
              <Path d={d} />
            </ClipPath>
          ) : null,
        )}
      </Defs>
      <Rect width={SIZE} height={SIZE} fill={page.ground} />
      {page.items.map((item, i) => {
        const turn = item.turn ? { rotation: item.turn, originX: middleOf(item)[0], originY: middleOf(item)[1] } : null;
        const edge = edges[i] ? `url(#${id}${i})` : undefined;
        if (item.kind === 'shape')
          return (
            <G key={i} clipPath={edge}>
              <Path d={item.d} fill={item.fill ?? 'none'} stroke={item.line} strokeWidth={item.line ? (item.thick ?? 2) : 0} strokeDasharray={item.dash} strokeLinejoin="round" strokeLinecap="round" opacity={item.fade ?? 1} {...turn} {...(item.move ? { transform: `translate(${item.move[0]} ${item.move[1]}) scale(${item.move[2]})` } : null)} />
            </G>
          );
        if (item.kind === 'words')
          return (
            <Text key={i} x={item.x} y={item.y} fontFamily={FAMILY[item.font]} fontSize={item.size} fill={item.hollow ? '#FFFFFF' : item.color} stroke={item.hollow ? item.color : undefined} strokeWidth={item.hollow ?? 0} textAnchor={item.align ?? 'start'} {...turn}>
              {item.text}
            </Text>
          );
        if (item.kind === 'drawing') return null;
        const href = pictures?.get(keyOf(item));
        const place = { x: item.x, y: item.y, width: item.w, height: item.h };
        if (item.kind === 'sticker') return href ? <Image key={i} {...place} href={{ uri: href }} preserveAspectRatio="xMidYMid meet" {...turn} /> : null;
        if (item.kind === 'ink')
          return href ? (
            <G key={i} clipPath={edge}>
              <Image {...place} href={{ uri: href }} preserveAspectRatio={edge ? 'xMidYMid slice' : 'xMidYMid meet'} />
            </G>
          ) : null;
        return (
          <G key={i} {...turn}>
            <Path d={edges[i]} fill="#D9C7A8" />
            {href ? (
              <G clipPath={edge}>
                <Image {...place} href={{ uri: href }} preserveAspectRatio="xMidYMid slice" />
              </G>
            ) : null}
          </G>
        );
      })}
    </Svg>
  );
});
