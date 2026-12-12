import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { useSearchParams } from '@storybook/nextjs-vite/navigation.mock';
import { ReadonlyURLSearchParams } from 'next/navigation';
import { useState } from 'react';
import { expect, spyOn, userEvent, waitFor, within } from 'storybook/test';

import { placeDetailFixture } from '../_model/place-detail';
import { PlaceMapView } from './place-map-view';

const destination = { latitude: 37.57, longitude: 126.98 };
const origin = { latitude: 37.56, longitude: 126.97 };
const meta = {
  title: 'App/Places/PlaceMapView',
  component: PlaceMapView,
  args: {
    place: placeDetailFixture,
    screen: 'directions',
    routeState: { destination, origin, transport: 'walking' },
  },
} satisfies Meta<typeof PlaceMapView>;
export default meta;

export const SwitchTransport: StoryObj<typeof meta> = {
  beforeEach: () => {
    const requests = spyOn(window, 'fetch').mockImplementation(async () =>
      Response.json({ path: [origin, destination], segments: [], durationSeconds: 600 }),
    );
    return () => {
      requests.mockRestore();
      useSearchParams.mockReset();
    };
  },
  render: function Directions(args) {
    const [query, setQuery] = useState(
      'originLatitude=37.56&originLongitude=126.97&destinationLatitude=37.57&destinationLongitude=126.98',
    );
    useSearchParams.mockReturnValue(new ReadonlyURLSearchParams(query));
    spyOn(window.history, 'pushState').mockImplementation((_, __, url) => setQuery(String(url)));
    return <PlaceMapView {...args} />;
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await canvas.findByRole('button', { name: /자동차.*10분/ });
    for (const name of [/대중교통/, /자동차/, /도보/]) {
      const button = canvas.getByRole('button', { name });
      await userEvent.click(button);
      await waitFor(() => expect(button).toHaveAttribute('aria-pressed', 'true'));
    }
    await expect(window.fetch).toHaveBeenCalledTimes(3);
  },
};
