// Smooth Scrolling with Lenis
// This provides better performance and more control than CSS scroll-behavior

const prefersReducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// Initialize Lenis smooth scrolling
let lenis;
let rafId;
let anchorHandler;

// Function to initialize smooth scrolling
function initSmoothScroll() {
  if (lenis) return;

  // Respect the user's reduced-motion preference — never hijack scrolling.
  if (prefersReducedMotion()) return;

  // Check if Lenis is available (loaded via CDN)
  if (typeof Lenis !== 'undefined') {
    lenis = new Lenis({
      duration: 1.2,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)), // https://www.desmos.com/calculator/brs54l4xou
      direction: 'vertical',
      gestureDirection: 'vertical',
      smooth: true,
      mouseMultiplier: 1,
      smoothTouch: false,
      touchMultiplier: 2,
      infinite: false,
    });

    // Single RAF driver for smooth scrolling
    function raf(time) {
      lenis.raf(time);
      rafId = requestAnimationFrame(raf);
    }

    rafId = requestAnimationFrame(raf);
  }
}

// Function to handle anchor link clicks for smooth scrolling
function initAnchorSmoothScroll() {
  if (anchorHandler) return;
  anchorHandler = function(e) {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    const target = e.target.closest('a[href*="#"]');

    // "#contact" and "/#contact" both, as long as they lead to the page we are on
    if (target && target.hash && target.pathname === window.location.pathname && target.origin === window.location.origin) {
      e.preventDefault();
      const href = target.hash;
      
      const targetElement = document.querySelector(href);
      
      if (targetElement) {
        if (lenis) {
          // Use Lenis for smooth scrolling
          lenis.scrollTo(targetElement, {
            duration: 1.5,
            easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t))
          });
        } else {
          // No Lenis (reduced motion, or library unavailable): jump to the
          // target, instantly when the user prefers reduced motion, smoothly otherwise.
          const top = targetElement.getBoundingClientRect().top + window.scrollY;
          window.scrollTo({ top, behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
        }
      }
    }
  };
  document.addEventListener('click', anchorHandler);
}

// Main initialization function
function initSmoothScrollSystem() {
  initSmoothScroll();
  initAnchorSmoothScroll();
}

// Initialize when DOM is ready
if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initSmoothScrollSystem);
} else {
  initSmoothScrollSystem();
}

// Add Turbo lifecycle support for Lenis
document.addEventListener('turbo:before-cache', () => {
  if (rafId) {
    cancelAnimationFrame(rafId);
    rafId = null;
  }
  if (lenis) {
    lenis.destroy();
    lenis = null;
  }
  if (anchorHandler) {
    document.removeEventListener("click", anchorHandler);
    anchorHandler = null;
  }
});

document.addEventListener('turbo:load', initSmoothScrollSystem);

// Export for potential use in other modules
export { lenis, initSmoothScroll, initAnchorSmoothScroll }; 