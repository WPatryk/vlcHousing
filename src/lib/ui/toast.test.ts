import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import * as React from 'react';
import {
  showToast,
  dismissToast,
  dismissAllToasts,
  getToasts,
  subscribeToasts,
  resetToastStore,
  useToasts,
} from './toast_store';

vi.mock('react', { spy: true });

describe('Toast Notification State Store', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    resetToastStore();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it('keeps the empty server snapshot stable when client toasts change', () => {
    const useSyncExternalStore = vi.mocked(React.useSyncExternalStore).mockReturnValue([]);
    useToasts();
    const getServerSnapshot = useSyncExternalStore.mock.calls[0][2];
    if (!getServerSnapshot) throw new Error('Server snapshot callback missing');

    const serverSnapshot = getServerSnapshot();
    expect(serverSnapshot).toEqual([]);
    expect(getServerSnapshot()).toBe(serverSnapshot);

    showToast('Client-only notification');
    useToasts();
    const getNextServerSnapshot = useSyncExternalStore.mock.calls[1][2];
    if (!getNextServerSnapshot) throw new Error('Server snapshot callback missing');
    expect(getNextServerSnapshot()).toBe(serverSnapshot);

    dismissAllToasts();
    expect(getNextServerSnapshot()).toBe(serverSnapshot);
  });

  it('should create a toast with default parameters from string input', () => {
    const id = showToast('Operation successful');
    const toasts = getToasts();

    expect(toasts).toHaveLength(1);
    expect(toasts[0].id).toBe(id);
    expect(toasts[0].message).toBe('Operation successful');
    expect(toasts[0].type).toBe('info');
    expect(toasts[0].duration).toBe(4000);
    expect(toasts[0].createdAt).toBeTypeOf('number');
  });

  it('should create a toast with custom type, duration, and action', () => {
    const onClick = vi.fn();
    const id = showToast({
      message: 'Box #04 marked as In Transit',
      type: 'success',
      duration: 6000,
      action: {
        label: 'Undo',
        onClick,
      },
    });

    const toasts = getToasts();
    expect(toasts).toHaveLength(1);
    expect(toasts[0].id).toBe(id);
    expect(toasts[0].message).toBe('Box #04 marked as In Transit');
    expect(toasts[0].type).toBe('success');
    expect(toasts[0].duration).toBe(6000);
    expect(toasts[0].action?.label).toBe('Undo');

    toasts[0].action?.onClick();
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('should handle async action callbacks', async () => {
    let resolved = false;
    const asyncAction = vi.fn(async () => {
      resolved = true;
    });

    showToast({
      message: 'Async test',
      action: {
        label: 'Retry',
        onClick: asyncAction,
      },
    });

    const toasts = getToasts();
    await toasts[0].action?.onClick();
    expect(asyncAction).toHaveBeenCalledTimes(1);
    expect(resolved).toBe(true);
  });

  it('should notify subscribers when a toast is shown and dismissed', () => {
    const subscriber = vi.fn();
    const unsubscribe = subscribeToasts(subscriber);

    const id = showToast('New notification');
    expect(subscriber).toHaveBeenCalledTimes(1);
    expect(subscriber).toHaveBeenLastCalledWith(
      expect.arrayContaining([expect.objectContaining({ message: 'New notification' })])
    );

    dismissToast(id);
    expect(subscriber).toHaveBeenCalledTimes(2);
    expect(subscriber).toHaveBeenLastCalledWith([]);

    unsubscribe();
    showToast('Ignored notification');
    expect(subscriber).toHaveBeenCalledTimes(2);
  });

  it('should support multiple independent subscribers', () => {
    const sub1 = vi.fn();
    const sub2 = vi.fn();
    const unsub1 = subscribeToasts(sub1);
    const unsub2 = subscribeToasts(sub2);

    const id = showToast('Multi-subscriber notification');
    expect(sub1).toHaveBeenCalledTimes(1);
    expect(sub2).toHaveBeenCalledTimes(1);

    unsub1();
    dismissToast(id);
    expect(sub1).toHaveBeenCalledTimes(1);
    expect(sub2).toHaveBeenCalledTimes(2);

    unsub2();
  });

  it('should auto-dismiss toast after default 4000ms duration', () => {
    showToast('Temporary message');
    expect(getToasts()).toHaveLength(1);

    vi.advanceTimersByTime(3999);
    expect(getToasts()).toHaveLength(1);

    vi.advanceTimersByTime(1);
    expect(getToasts()).toHaveLength(0);
  });

  it('should respect custom duration for auto-dismiss', () => {
    showToast({
      message: 'Quick alert',
      duration: 1500,
    });
    expect(getToasts()).toHaveLength(1);

    vi.advanceTimersByTime(1499);
    expect(getToasts()).toHaveLength(1);

    vi.advanceTimersByTime(1);
    expect(getToasts()).toHaveLength(0);
  });

  it('should not auto-dismiss persistent toasts (duration = 0)', () => {
    const id = showToast({
      message: 'Critical legal update required',
      duration: 0,
      type: 'warning',
    });

    vi.advanceTimersByTime(100000);
    expect(getToasts()).toHaveLength(1);
    expect(getToasts()[0].id).toBe(id);

    dismissToast(id);
    expect(getToasts()).toHaveLength(0);
  });

  it('should dismiss all active toasts and cancel their timers', () => {
    showToast('Message 1');
    showToast('Message 2');
    showToast('Message 3');
    expect(getToasts()).toHaveLength(3);

    dismissAllToasts();
    expect(getToasts()).toHaveLength(0);

    vi.advanceTimersByTime(10000);
    expect(getToasts()).toHaveLength(0);
  });

  it('should cap queue length to 5 by evicting oldest toasts', () => {
    for (let i = 1; i <= 7; i++) {
      showToast('Toast ' + i);
    }

    const currentToasts = getToasts();
    expect(currentToasts).toHaveLength(5);
    expect(currentToasts[0].message).toBe('Toast 3');
    expect(currentToasts[4].message).toBe('Toast 7');
  });

  it('should handle non-existent toast ID dismissals gracefully', () => {
    const listener = vi.fn();
    subscribeToasts(listener);

    dismissToast('non-existent-id-999');
    expect(listener).not.toHaveBeenCalled();
    expect(getToasts()).toHaveLength(0);
  });

  it('should reset store completely on resetToastStore', () => {
    showToast('Message to clear');
    const listener = vi.fn();
    subscribeToasts(listener);

    resetToastStore();
    expect(getToasts()).toHaveLength(0);
    expect(listener).toHaveBeenCalledTimes(1);

    showToast('Brand new message');
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it('should support dismissing toasts in arbitrary order without interfering with other timers', () => {
    const id1 = showToast({ message: 'First', duration: 3000 });
    const id2 = showToast({ message: 'Second', duration: 5000 });
    const id3 = showToast({ message: 'Third', duration: 7000 });

    expect(getToasts()).toHaveLength(3);

    // Dismiss middle toast
    dismissToast(id2);
    expect(getToasts().map((t) => t.id)).toEqual([id1, id3]);

    // Advance to 3000ms: first should dismiss, third should remain
    vi.advanceTimersByTime(3000);
    expect(getToasts().map((t) => t.id)).toEqual([id3]);

    // Advance remaining 4000ms: third should dismiss
    vi.advanceTimersByTime(4000);
    expect(getToasts()).toHaveLength(0);
  });
});
