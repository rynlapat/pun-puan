import { beforeEach, describe, expect, it } from 'vitest';
import { clearIdentity, getIdentity, setIdentity } from './identity';

const KEY = 'pun-puan.identity.v1';
const token = '0123456789abcdef'.repeat(4);
const store = (v: unknown) => localStorage.setItem(KEY, JSON.stringify(v));

beforeEach(() => localStorage.clear());

describe('identity', () => {
  it('round-trips through localStorage', () => {
    setIdentity({ playerId: 'p-1', token });
    expect(getIdentity()).toEqual({ playerId: 'p-1', token });
  });

  it('is null when nothing is stored', () => {
    expect(getIdentity()).toBeNull();
  });

  it('is null for corrupt JSON', () => {
    localStorage.setItem(KEY, '{not json');
    expect(getIdentity()).toBeNull();
  });

  it('is null for a short or non-hex token', () => {
    store({ playerId: 'p-1', token: 'abc123' });
    expect(getIdentity()).toBeNull();
    store({ playerId: 'p-1', token: token.toUpperCase() });
    expect(getIdentity()).toBeNull();
    store({ playerId: 'p-1', token: token + '0' });
    expect(getIdentity()).toBeNull();
  });

  it('is null for a bad playerId or a non-object', () => {
    store({ playerId: '', token });
    expect(getIdentity()).toBeNull();
    store({ playerId: 'x'.repeat(65), token });
    expect(getIdentity()).toBeNull();
    store({ playerId: 7, token });
    expect(getIdentity()).toBeNull();
    store(null);
    expect(getIdentity()).toBeNull();
    store('p-1');
    expect(getIdentity()).toBeNull();
  });

  it('clearIdentity removes it', () => {
    setIdentity({ playerId: 'p-1', token });
    clearIdentity();
    expect(getIdentity()).toBeNull();
    expect(localStorage.getItem(KEY)).toBeNull();
  });
});
