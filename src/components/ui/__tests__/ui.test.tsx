import { fireEvent, render, screen } from '@testing-library/react-native';

import { Button } from '../Button';
import { Chip } from '../Chip';
import { MoneyText } from '../MoneyText';
import { SegmentedControl } from '../SegmentedControl';
import { TextField } from '../TextField';

describe('componentes de UI', () => {
  it('Button chama onPress e respeita disabled', async () => {
    const onPress = jest.fn();
    const { rerender } = await render(<Button label="Salvar" onPress={onPress} />);
    await fireEvent.press(screen.getByRole('button', { name: 'Salvar' }));
    expect(onPress).toHaveBeenCalledTimes(1);

    await rerender(<Button label="Salvar" onPress={onPress} disabled />);
    await fireEvent.press(screen.getByRole('button', { name: 'Salvar' }));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('Chip expõe o estado selecionado', async () => {
    await render(<Chip label="Seguro" selected onPress={() => {}} />);
    expect(screen.getByRole('button', { name: 'Seguro' })).toBeSelected();
  });

  it('SegmentedControl troca de opção', async () => {
    const onChange = jest.fn();
    await render(
      <SegmentedControl
        options={[
          { value: 'litros', label: 'Litros' },
          { value: 'valor', label: 'Valor pago' },
        ]}
        value="litros"
        onChange={onChange}
      />,
    );
    expect(screen.getByRole('tab', { name: 'Litros' })).toBeSelected();
    await fireEvent.press(screen.getByRole('tab', { name: 'Valor pago' }));
    expect(onChange).toHaveBeenCalledWith('valor');
  });

  it('TextField mostra o erro no lugar da ajuda', async () => {
    await render(<TextField label="Odômetro" helper="Em km" error="Valor inválido" />);
    expect(screen.getByText('Valor inválido')).toBeOnTheScreen();
    expect(screen.queryByText('Em km')).toBeNull();
  });

  it('MoneyText formata centavos', async () => {
    await render(<MoneyText cents={28990} />);
    expect(screen.getByText('R$ 289,90')).toBeOnTheScreen();
  });
});
