import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import HomeCategorySection from '@/components/home/HomeCategorySection';

const media = vi.hoisted(() => ({ mobile: true }));
vi.mock('@/utilities/hooks/useMediaQuery', () => ({ useMediaQuery: () => media.mobile }));
vi.mock('next/image', () => ({ default: (props: any) => <img alt={props.alt} /> }));

const categories = [
  { id: 1, name: 'Freshly Arrived', image: 'a.png' },
  { id: 2, name: 'Seasonal', image: 'b.png' }
];
const blends = [{ id: 15, name: 'Blends', image: 'blends.png' }];

const grid = () => screen.getByText('Freshly Arrived').closest('a')!.parentElement!;

describe('HomeCategorySection spacing', () => {
  it('mobile, blends first: small top gap and room below the banner for the lifted images', () => {
    media.mobile = true;
    render(<HomeCategorySection categories={categories} blendsCategory={blends} title="Shop By Category" />);
    expect(grid().className).toContain('mob:pt-[2vw]');
    expect(grid().className).not.toContain('mob:pt-[10vw]');
    const banner = screen.getByAltText('Blends').closest('a')!;
    expect(grid().firstElementChild).toBe(banner);
    expect(banner.className).toContain('mob:mb-[2vw]');
    expect(banner.className).toContain('mob:col-span-3'); // full width in the 3-column mobile grid
  });

  it('mobile, normal category first: top gap matches the 10vw image lift', () => {
    media.mobile = true;
    render(<HomeCategorySection categories={categories} title="Shop By Category" />);
    expect(grid().className).toContain('mob:pt-[10vw]');
    expect(grid().className).toContain('mob:grid-cols-3');
  });

  it('desktop keeps the lifted-image gap (blends renders last there)', () => {
    media.mobile = false;
    render(<HomeCategorySection categories={categories} blendsCategory={blends} title="Shop By Category" />);
    expect(grid().className).toContain('mob:pt-[10vw]');
    expect(grid().lastElementChild).toBe(screen.getByAltText('Blends').closest('a'));
  });
});
