'use client';

import { useEffect, useRef } from 'react';

const BubbleBackground = () => {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const createBubble = () => {
      const bubble = document.createElement('div');
      bubble.className = 'bubble';

      const size = Math.random() * 60 + 20;
      const left = Math.random() * 100;
      const animationDuration = Math.random() * 10 + 8;
      const animationDelay = Math.random() * 5;

      bubble.style.width = `${size}px`;
      bubble.style.height = `${size}px`;
      bubble.style.left = `${left}%`;
      bubble.style.animationDuration = `${animationDuration}s`;
      bubble.style.animationDelay = `${animationDelay}s`;

      container.appendChild(bubble);

      setTimeout(() => {
        if (container.contains(bubble)) {
          container.removeChild(bubble);
        }
      }, (animationDuration + animationDelay) * 1000);
    };

    createBubble();
    const bubbleInterval = setInterval(createBubble, 2000);

    return () => clearInterval(bubbleInterval);
  }, []);

  return <div ref={containerRef} className="bubble-bg" />;
};

export default BubbleBackground;