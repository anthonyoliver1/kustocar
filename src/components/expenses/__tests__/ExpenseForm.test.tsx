import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import mockSafeArea from 'react-native-safe-area-context/jest/mock';

import type { Vehicle } from '@/db/schema';
import { emptyExpenseForm } from '@/forms/expenseForm';

import { ExpenseForm } from '../ExpenseForm';

const mockOdometerBefore = jest.fn();

jest.mock('react-native-safe-area-context', () => mockSafeArea);
// O formulário só usa o router nos atalhos; o pacote inteiro não carrega no Jest (ESM).
jest.mock('expo-router', () => ({ router: { replace: jest.fn() } }));
// O banco e os arquivos dependem de módulos nativos; o formulário só os usa na edição e nas fotos.
jest.mock('@/db/repositories/expenses', () => ({ odometerBefore: () => mockOdometerBefore() }));
jest.mock('@/files/images', () => ({ saveImage: jest.fn() }));

const vehicle = (values: Partial<Vehicle>) => ({ odometerKm: 1000, ...values }) as Vehicle;
const plugin = vehicle({
  id: 1,
  nickname: 'Híbrido',
  powertrain: 'hibrido_plugin',
  odometerKm: 35000,
});
const moto = vehicle({ id: 2, nickname: 'Moto', powertrain: 'combustao', odometerKm: 8000 });

describe('veículo no formulário de despesa', () => {
  it('troca o veículo, limpa o odômetro, ajusta a categoria e salva no escolhido', async () => {
    const onSave = jest.fn();
    await render(
      <ExpenseForm
        mode="create"
        vehicles={[plugin, moto]}
        defaultValues={{
          ...emptyExpenseForm(plugin.id),
          amountCents: 5000,
          description: 'Teste',
          category: 'recarga',
          odometerKm: '35100',
        }}
        onSave={onSave}
      />,
    );
    expect(screen.getByRole('button', { name: 'Híbrido' })).toBeSelected();

    await fireEvent.press(screen.getByRole('button', { name: 'Moto' }));
    expect(screen.getByRole('button', { name: 'Moto' })).toBeSelected();
    expect(screen.getByRole('button', { name: 'Outros' })).toBeSelected();
    expect(screen.queryByRole('button', { name: 'Recarga' })).toBeNull();

    await fireEvent.press(screen.getByRole('button', { name: 'Salvar despesa' }));
    await waitFor(() => expect(onSave).toHaveBeenCalledTimes(1));
    expect(onSave.mock.calls[0][0]).toMatchObject({
      vehicleId: moto.id,
      category: 'outros',
      odometerKm: null,
    });
  });

  it('com um veículo só, não mostra a escolha', async () => {
    await render(
      <ExpenseForm
        mode="create"
        vehicles={[moto]}
        defaultValues={emptyExpenseForm(moto.id)}
        onSave={jest.fn()}
      />,
    );
    expect(screen.getByText('Moto')).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Moto' })).toBeNull();
  });
});

describe('odômetro no formulário de despesa', () => {
  it('mostra o ponto de milhar ao digitar e salva só o número', async () => {
    const onSave = jest.fn();
    await render(
      <ExpenseForm
        mode="create"
        vehicles={[moto]}
        defaultValues={{
          ...emptyExpenseForm(moto.id),
          amountCents: 5000,
          description: 'Teste',
          odometerKm: '8.000',
        }}
        onSave={onSave}
      />,
    );
    await fireEvent.changeText(
      screen.getByDisplayValue('8000', { includeHiddenElements: true }),
      '8150',
    );
    expect(screen.getByText('8.150')).toBeOnTheScreen();

    await fireEvent.press(screen.getByRole('button', { name: 'Salvar despesa' }));
    await waitFor(() => expect(onSave).toHaveBeenCalledTimes(1));
    expect(onSave.mock.calls[0][0]).toMatchObject({ odometerKm: 8150 });
  });

  it('na edição, o odômetro que não mudou não é validado de novo', async () => {
    const onSave = jest.fn();
    await render(
      <ExpenseForm
        mode="edit"
        vehicles={[moto]}
        editingExpenseId={7}
        defaultValues={{
          ...emptyExpenseForm(moto.id),
          amountCents: 5000,
          description: 'Teste',
          odometerKm: '7.500',
        }}
        onSave={onSave}
      />,
    );
    // O último registro é maior: se o odômetro fosse validado, daria erro e não salvaria.
    mockOdometerBefore.mockReturnValue(9000);
    await fireEvent.press(screen.getByRole('button', { name: 'Salvar alterações' }));
    await waitFor(() => expect(onSave).toHaveBeenCalledTimes(1));
    expect(onSave.mock.calls[0][0]).toMatchObject({ odometerKm: 7500 });
  });
});

describe('"Lembrar da próxima" no formulário de despesa', () => {
  const car = vehicle({
    id: 3,
    nickname: 'Carro',
    powertrain: 'combustao',
    odometerKm: 35040,
    remindersEnabled: true,
  });
  const renderForm = async (onSave = jest.fn(), overrides: Partial<Vehicle> = {}) => {
    await render(
      <ExpenseForm
        mode="create"
        vehicles={[{ ...car, ...overrides }]}
        defaultValues={{
          ...emptyExpenseForm(car.id),
          amountCents: 5000,
          description: 'Troca de óleo',
          date: '2026-11-28T10:00',
        }}
        onSave={onSave}
      />,
    );
    return onSave;
  };
  const turnOn = () => fireEvent(screen.getByLabelText('Lembrar da próxima'), 'valueChange', true);

  it('só mostra as opções com a chave ligada', async () => {
    await renderForm();
    expect(screen.queryByText('Lembrar por')).toBeNull();
    await turnOn();
    expect(screen.getByRole('tab', { name: 'Os dois' })).toBeSelected();
    expect(
      screen.getByText('Aos 45.040 km ou em 28/11/2027, o que vier primeiro'),
    ).toBeOnTheScreen();
  });

  it('trocar para km mostra só os km e salva a escolha', async () => {
    const onSave = await renderForm();
    await turnOn();
    await fireEvent.press(screen.getByRole('tab', { name: 'Km' }));
    await fireEvent.changeText(
      screen.getByDisplayValue('10000', { includeHiddenElements: true }),
      '5000',
    );
    expect(screen.getByText('Aos 40.040 km')).toBeOnTheScreen();
    expect(screen.queryByText('Na data')).toBeNull();

    await fireEvent.press(screen.getByRole('button', { name: 'Salvar despesa' }));
    await waitFor(() => expect(onSave).toHaveBeenCalledTimes(1));
    expect(onSave.mock.calls[0][0]).toMatchObject({
      nextReminder: { dueDate: null, kmAhead: 5000 },
    });
    expect(onSave.mock.calls[0][0]).not.toHaveProperty('remindKm');
  });

  it('a sugestão acompanha a categoria até a pessoa escolher', async () => {
    await renderForm();
    await turnOn();
    await fireEvent.press(screen.getByRole('button', { name: 'Seguro' }));
    expect(screen.getByRole('tab', { name: 'Data' })).toBeSelected();
    expect(screen.getByText('Em 28/11/2027')).toBeOnTheScreen();

    await fireEvent.press(screen.getByRole('tab', { name: 'Km' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Manutenção' }));
    expect(screen.getByRole('tab', { name: 'Km' })).toBeSelected();
  });

  it('avisa quando os lembretes do veículo estão desligados', async () => {
    await renderForm(jest.fn(), { remindersEnabled: false });
    await turnOn();
    expect(screen.getByText(/lembretes deste veículo estão desligados/)).toBeOnTheScreen();
  });
});
