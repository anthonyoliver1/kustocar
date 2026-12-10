import { fireEvent, render, screen } from '@testing-library/react-native';

import { VehicleTile } from '../VehicleTile';

jest.mock('@/files/images', () => ({
  currentImageUri: (uri: string) => uri.replace('/antigo/', '/novo/'),
}));

const photo = () => screen.queryByTestId('vehicle-photo', { includeHiddenElements: true });
const tile = (photoUri: string | null) => (
  <VehicleTile vehicle={{ type: 'carro', photoUri }} background="surface2" size={44} />
);

describe('VehicleTile', () => {
  it('sem foto, mostra o ícone', async () => {
    await render(tile(null));
    expect(photo()).toBeNull();
  });

  it('com foto, abre pelo caminho atual', async () => {
    await render(tile('file:///antigo/polo.jpg'));
    expect(photo()).toHaveProp('source', { uri: 'file:///novo/polo.jpg' });
  });

  it('se a foto não abrir, mostra o ícone; com outra foto, tenta de novo', async () => {
    const { rerender } = await render(tile('file:///antigo/quebrada.jpg'));
    await fireEvent(photo()!, 'error');
    expect(photo()).toBeNull();

    await rerender(tile('file:///antigo/nova.jpg'));
    expect(photo()).toHaveProp('source', { uri: 'file:///novo/nova.jpg' });
  });
});
