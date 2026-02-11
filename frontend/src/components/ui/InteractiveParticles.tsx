import React, { useEffect, useRef } from 'react';

interface Particle {
    x: number;
    y: number;
    vx: number;
    vy: number;
    baseX: number;
    baseY: number;
    size: number;
    density: number;
    color: string;
}

export const InteractiveParticles: React.FC = () => {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const mouseRef = useRef({ x: 0, y: 0, radius: 150 });

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        let animationFrameId: number;
        let particles: Particle[] = [];

        const handleResize = () => {
            canvas.width = window.innerWidth;
            canvas.height = window.innerHeight;
            initParticles();
        };

        const handleMouseMove = (event: MouseEvent) => {
            mouseRef.current.x = event.x;
            mouseRef.current.y = event.y;
        };

        const initParticles = () => {
            particles = [];
            // Increased density: Divider changed from 10000 to 4000 (2.5x more particles)
            const particleCount = (canvas.width * canvas.height) / 4000;

            for (let i = 0; i < particleCount; i++) {
                const size = Math.random() * 2 + 1; // Base size
                const x = Math.random() * canvas.width;
                const y = Math.random() * canvas.height;
                const vx = (Math.random() - 0.5) * 0.5; // Slow drift velocity
                const vy = (Math.random() - 0.5) * 0.5;
                const color = Math.random() > 0.5 ? 'rgba(74, 144, 226, ' : 'rgba(147, 51, 234, '; // Blue or Violet base

                particles.push({
                    x,
                    y,
                    vx,
                    vy,
                    baseX: x,
                    baseY: y,
                    size,
                    density: (Math.random() * 30) + 1,
                    color
                });
            }
        };


        const animate = () => {
            ctx.clearRect(0, 0, canvas.width, canvas.height);

            // Update and Draw Particles
            for (let i = 0; i < particles.length; i++) {
                let p = particles[i];

                // Movement
                p.x += p.vx;
                p.y += p.vy;

                // Bounce off edges
                if (p.x < 0 || p.x > canvas.width) p.vx *= -1;
                if (p.y < 0 || p.y > canvas.height) p.vy *= -1;

                // Mouse Interaction
                const dx = mouseRef.current.x - p.x;
                const dy = mouseRef.current.y - p.y;
                const distance = Math.sqrt(dx * dx + dy * dy);
                const maxDistance = mouseRef.current.radius;

                // Interaction: Grow & Move
                let currentSize = p.size;
                let currentOpacity = 0.3; // Base opacity

                if (distance < maxDistance) {
                    const forceDirectionX = dx / distance;
                    const forceDirectionY = dy / distance;
                    const force = (maxDistance - distance) / maxDistance;

                    // Repel
                    const repelForce = 2;
                    p.x -= forceDirectionX * force * repelForce;
                    p.y -= forceDirectionY * force * repelForce;

                    // Grow
                    const growthFactor = 4;
                    currentSize = p.size + (growthFactor * force);
                    currentOpacity = 0.8; // Brighter on interact
                }

                drawParticle(p, currentSize, currentOpacity);

                // Connect Particles (Constellation Effect)
                // Nested loop: only check particles AFTER the current one to avoid double drawing
                for (let j = i + 1; j < particles.length; j++) {
                    const p2 = particles[j];
                    const dx2 = p.x - p2.x;
                    const dy2 = p.y - p2.y;
                    const dist2 = Math.sqrt(dx2 * dx2 + dy2 * dy2);

                    // Connection distance usually ~100-150px
                    if (dist2 < 120) {
                        ctx.beginPath();
                        // Increased line opacity for better visibility
                        // Was 0.15, now 0.25 max
                        ctx.strokeStyle = `rgba(100, 116, 139, ${0.25 - (dist2 / 120) * 0.25})`;
                        ctx.lineWidth = 0.5;
                        ctx.moveTo(p.x, p.y);
                        ctx.lineTo(p2.x, p2.y);
                        ctx.stroke();
                    }
                }
            }
            animationFrameId = requestAnimationFrame(animate);
        };

        const drawParticle = (p: Particle, radius: number, opacity: number) => {
            if (!ctx) return;
            ctx.beginPath();
            const limitedRadius = Math.max(0, radius); // Safety
            ctx.arc(p.x, p.y, limitedRadius, 0, Math.PI * 2);
            ctx.fillStyle = p.color + opacity + ')';
            ctx.fill();
        }

        // Init
        window.addEventListener('resize', handleResize);
        window.addEventListener('mousemove', handleMouseMove);
        handleResize();
        animate();

        return () => {
            window.removeEventListener('resize', handleResize);
            window.removeEventListener('mousemove', handleMouseMove);
            cancelAnimationFrame(animationFrameId);
        };
    }, []);

    return (
        <canvas
            ref={canvasRef}
            className="absolute top-0 left-0 w-full h-full pointer-events-none z-0"
        />
    );
};
