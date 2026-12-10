import { renderHook } from '@testing-library/react-native';
import * as ReactNative from 'react-native';

import { useSettingsStore } from '@/store/useSettingsStore';

import { colors } from '../tokens';
import { useTheme } from '../useTheme';

describe('useTheme', () => {
  afterEach(() => {
    jest.restoreAllMocks();
    useSettingsStore.setState({ themeMode: 'auto' });
  });

  it('segue o sistema no modo automático', async () => {
    jest.spyOn(ReactNative, 'useColorScheme').mockReturnValue('dark');
    const { result } = await renderHook(() => useTheme());
    expect(result.current.scheme).toBe('dark');
    expect(result.current.colors).toEqual(colors.dark);
  });

  it('usa claro quando o sistema não informa o esquema', async () => {
    jest.spyOn(ReactNative, 'useColorScheme').mockReturnValue(null);
    const { result } = await renderHook(() => useTheme());
    expect(result.current.scheme).toBe('light');
  });

  it('respeita o modo escolhido em Ajustes', async () => {
    jest.spyOn(ReactNative, 'useColorScheme').mockReturnValue('dark');
    useSettingsStore.setState({ themeMode: 'light' });
    const { result } = await renderHook(() => useTheme());
    expect(result.current.scheme).toBe('light');
  });
});
