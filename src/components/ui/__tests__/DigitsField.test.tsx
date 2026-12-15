import { fireEvent, render, screen } from '@testing-library/react-native';
import { useState } from 'react';

import { maskKm, maskMoney } from '@/domain/input';

import { DigitsField } from '../DigitsField';

/** O campo que recebe a digitação fica escondido; o valor formatado é só exibido. */
const hiddenInput = (digits: string) =>
  screen.getByDisplayValue(digits, { includeHiddenElements: true });

function Field({ initial = '', format }: { initial?: string; format: (digits: string) => string }) {
  const [value, setValue] = useState(initial);
  return (
    <DigitsField
      label="Campo"
      variant="grouped"
      value={value}
      onChangeText={setValue}
      format={format}
      maxDigits={10}
      placeholder="vazio"
    />
  );
}

/** Digita uma tecla por vez e confere que o campo escondido nunca é reescrito. */
async function typeKeys(keys: string) {
  let typed = '';
  for (const key of keys) {
    const input = hiddenInput(typed);
    typed += key;
    await fireEvent.changeText(input, typed);
    expect(hiddenInput(typed)).toBeOnTheScreen();
  }
}

describe('DigitsField', () => {
  it('mostra o odômetro formatado sem mexer no que foi digitado', async () => {
    await render(<Field format={maskKm} />);
    expect(screen.getByText('vazio')).toBeOnTheScreen();
    await typeKeys('35120');
    expect(screen.getByText('35.120')).toBeOnTheScreen();
  });

  it('mostra o preço formatado sem mexer no que foi digitado', async () => {
    await render(<Field format={maskMoney} />);
    await typeKeys('12345');
    expect(screen.getByText('123,45')).toBeOnTheScreen();
  });

  it('apagar tudo volta ao exemplo', async () => {
    await render(<Field format={maskMoney} initial="0,05" />);
    await fireEvent.changeText(hiddenInput('5'), '');
    expect(screen.getByText('vazio')).toBeOnTheScreen();
  });

  it('mostra o preço antigo com três casas como foi salvo', async () => {
    await render(<Field format={maskMoney} initial="5,999" />);
    expect(screen.getByText('5,999')).toBeOnTheScreen();
    await fireEvent.changeText(hiddenInput('5999'), '599');
    expect(screen.getByText('5,99')).toBeOnTheScreen();
  });

  it('o leitor de tela encontra o nome e o valor', async () => {
    await render(<Field format={maskKm} initial="48.320" />);
    expect(screen.getByRole('button', { name: 'Campo: 48.320' })).toBeOnTheScreen();
  });
});
