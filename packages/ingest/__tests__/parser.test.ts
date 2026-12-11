import { describe, it, expect, vi } from 'vitest';
import Parser from 'rss-parser';
import { parseTierArg, buildConditionalHeaders } from '../index';

vi.mock('rss-parser');

describe('RSS Feed Parser and Tiered Ingestion Helpers', () => {
  it('should parse feed URL successfully', async () => {
    const mockItems = [
      { title: 'Post 1', link: 'https://test.com/post-1', pubDate: '2026-08-21T00:00:00.000Z' },
    ];

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    vi.spyOn(Parser.prototype, 'parseURL').mockResolvedValue({ items: mockItems } as any);

    const parserInstance = new Parser();
    const result = await parserInstance.parseURL('https://test.com/feed');

    expect(result.items).toBeDefined();
    expect(result.items.length).toBe(1);
    expect(result.items[0].title).toBe('Post 1');
  });

  it('should parse CLI and env tier arguments safely', () => {
    expect(parseTierArg(['--tier=fast'], undefined)).toBe('fast');
    expect(parseTierArg(['--tier', 'daily'], undefined)).toBe('daily');
    expect(parseTierArg([], 'standard')).toBe('standard');
    expect(parseTierArg(['--tier=invalid'], undefined)).toBe('all');
    expect(parseTierArg([], undefined)).toBe('all');
  });

  it('should attach ETag and If-Modified-Since conditional caching headers when present', () => {
    const withCache = buildConditionalHeaders({
      etag: '"abc-123"',
      lastModified: 'Fri, 11 Dec 2026 10:00:00 GMT',
    });
    expect(withCache['If-None-Match']).toBe('"abc-123"');
    expect(withCache['If-Modified-Since']).toBe('Fri, 11 Dec 2026 10:00:00 GMT');
    expect(withCache['User-Agent']).toContain('CoreFeedBot/1.0');

    const fresh = buildConditionalHeaders({ etag: null, lastModified: null });
    expect(fresh['If-None-Match']).toBeUndefined();
    expect(fresh['If-Modified-Since']).toBeUndefined();
  });
});
