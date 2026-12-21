// Grow in from nothing (scale 0 -> 1), for small solid marks: the logo, the primary button,
// and square anchor markers. Same play semantics as TextFx: undefined = once in view.
export function popIn(play: boolean | undefined, delay: number) {
  const variants = {
    hidden: { scale: 0 },
    visible: {
      scale: 1,
      transition: { duration: 0.75, delay, ease: [0.22, 1, 0.36, 1] as const },
    },
  };
  return play === undefined
    ? { variants, initial: 'hidden', whileInView: 'visible', viewport: { once: true } }
    : { variants, initial: 'hidden', animate: play ? 'visible' : 'hidden' };
}
