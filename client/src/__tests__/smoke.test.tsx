import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

describe('client test setup', () => {
  it('renders a React element in jsdom', () => {
    render(<div>TeamBoard</div>);
    expect(screen.getByText('TeamBoard')).toBeInTheDocument();
  });
});
