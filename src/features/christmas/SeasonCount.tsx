import { useEffect, useRef, useState } from "react";

export function SeasonCount({ value }: { value: number }) {
  const element = useRef<HTMLElement>(null);
  const [animated, setAnimated] = useState({ value, display: value });

  useEffect(() => {
    if (!element.current || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let frame = 0;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      const start = performance.now();
      const animate = (now: number) => {
        const progress = Math.min((now - start) / 1000, 1);
        setAnimated({ value, display: Math.round(value * (1 - (1 - progress) ** 3)) });
        if (progress < 1) frame = requestAnimationFrame(animate);
      };
      frame = requestAnimationFrame(animate);
    }, { threshold: 0.6 });
    observer.observe(element.current);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [value]);

  const display = animated.value === value ? animated.display : value;
  return <strong ref={element} aria-label={value.toLocaleString("pt-BR")}><span aria-hidden="true">{display.toLocaleString("pt-BR")}</span></strong>;
}
