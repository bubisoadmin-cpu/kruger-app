// Two fingers move the map twice for every picture the screen shows. This draws it once: the ground
// and everything standing on it, together in the next frame.
type Job = { current: () => void };
const jobs = new Set<Job>();
let asked = 0;

export function onceAFrame(job: Job) {
  jobs.add(job);
  asked ||= requestAnimationFrame(() => {
    asked = 0;
    const now = [...jobs];
    jobs.clear();
    for (const one of now) one.current();
  });
}
