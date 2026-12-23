/**
 * Calls `loadMore` when the user scrolls close to a trigger element at the end of a list.
 *
 * An IntersectionObserver only reports changes. If the trigger is still visible after a page
 * was added (tall screens), nothing would fire again, so call `check()` after every page.
 */
export class ScrollPager {
  private observer: IntersectionObserver | null = null;
  private trigger: Element | null = null;

  constructor(private loadMore: () => void) {}

  attach(trigger: Element, scrollElement: Element) {
    this.destroy();
    this.trigger = trigger;
    this.observer = new IntersectionObserver(
      entries => {
        if (entries[entries.length - 1].isIntersecting) this.loadMore();
      },
      { root: scrollElement, rootMargin: '300px' }
    );
    this.observer.observe(trigger);
  }

  check() {
    if (!this.observer || !this.trigger) return;
    this.observer.unobserve(this.trigger);
    this.observer.observe(this.trigger);
  }

  destroy() {
    this.observer?.disconnect();
    this.observer = null;
    this.trigger = null;
  }
}
