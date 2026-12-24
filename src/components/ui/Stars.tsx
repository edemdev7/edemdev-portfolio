"use client";
import { m, useReducedMotion } from "framer-motion";

const star = "M12 1.8l3 6.700 7.200.800-5.400 4.900 1.500 7.200L12 17.700l-6.300 3.700 1.500-7.200L1.800 9.300 9 8.500z";

/** Rating with a meaning: one star per criterion met (see data/projects.ts). */
export function Stars({ value, label, size = 22 }: { value: number; label: string; size?: number }) {
  const still = useReducedMotion();
  return (
    <span role="img" aria-label={label} className="inline-flex gap-1">
      {[0, 1, 2, 3, 4].map((i) => (
        <m.svg key={i} width={size} height={size} viewBox="0 0 24 24" aria-hidden
          initial={still ? false : { scale: 0.4, rotate: -50 }} whileInView={{ scale: 1, rotate: 0 }} viewport={{ once: true }}
          transition={{ type: "spring", stiffness: 380, damping: 16, delay: i * 0.07 }}>
          <path d={star} fill={i < value ? "#ffcf4d" : "none"} stroke={i < value ? "#ffcf4d" : "#fff3e6"} strokeOpacity={i < value ? 1 : 0.45} strokeWidth="1.5" strokeLinejoin="round" />
        </m.svg>
      ))}
    </span>
  );
}
