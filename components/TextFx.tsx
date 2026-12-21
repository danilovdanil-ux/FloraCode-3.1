import React, { Fragment } from 'react';
import { motion, type Variants } from 'framer-motion';

const EASE = [0.22, 1, 0.36, 1] as const;

function trigger(play: boolean | undefined) {
  return play === undefined
    ? { initial: 'hidden', whileInView: 'visible', viewport: { once: true, amount: 0.25 } }
    : { initial: 'hidden', animate: play ? 'visible' : 'hidden' };
}

type FxProps = {
  play?: boolean;
  delay?: number;
  className?: string;
};

const wordVariants: Variants = {
  hidden: { opacity: 0, filter: 'blur(8px)' },
  visible: (delay: number) => ({
    opacity: 1,
    filter: 'blur(0px)',
    transition: { duration: 0.6, delay, ease: 'easeOut' },
  }),
};

/** Words come into focus one after another while keeping natural wrapping. */
export function BlurWords({
  text,
  play,
  delay = 0,
  stagger = 0.065,
  className,
}: FxProps & { text: string; stagger?: number }) {
  const words = text.split(' ');
  return (
    <motion.span className={className} {...trigger(play)}>
      {words.map((word, i) => (
        <Fragment key={i}>
          <motion.span className="inline-block" custom={delay + i * stagger} variants={wordVariants}>
            {word}
          </motion.span>
          {i < words.length - 1 ? ' ' : null}
        </Fragment>
      ))}
    </motion.span>
  );
}

const letterVariants: Variants = {
  hidden: { opacity: 0 },
  visible: (delay: number) => ({ opacity: 1, transition: { duration: 0.75, delay, ease: 'easeOut' } }),
};

function scatter(i: number) {
  const x = Math.sin((i + 1) * 12.9898) * 43758.5453;
  return x - Math.floor(x);
}

/** Letters fade in in a stable pseudo-random order, without shifting layout. */
export function LetterFade({
  text,
  play,
  delay = 0,
  spread = 0.85,
  className,
}: FxProps & { text: string; spread?: number }) {
  return (
    <motion.span className={className} {...trigger(play)}>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true">
        {text.split('').map((char, i) => (
          <motion.span key={i} custom={delay + scatter(i) * spread} variants={letterVariants}>
            {char}
          </motion.span>
        ))}
      </span>
    </motion.span>
  );
}

const lineVariants: Variants = {
  hidden: { y: '110%' },
  visible: (delay: number) => ({ y: '0%', transition: { duration: 0.8, delay, ease: EASE } }),
};

/** Each line slides up from behind its own safe mask (preserving ascenders/descenders). */
export function RevealLines({
  lines,
  play,
  delay = 0,
  stagger = 0.1,
  className,
}: FxProps & { lines: string[]; stagger?: number }) {
  return (
    <motion.span className={`flex flex-col ${className ?? ''}`} {...trigger(play)}>
      {lines.map((line, i) => (
        <span key={i} className="-my-[0.2em] block overflow-hidden py-[0.2em]">
          <motion.span className="block" custom={delay + i * stagger} variants={lineVariants}>
            {line}
          </motion.span>
        </span>
      ))}
    </motion.span>
  );
}
