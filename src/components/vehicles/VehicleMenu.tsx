import {
  DropdownMenu,
  DropdownMenuItem,
  Host as ComposeHost,
  RNHostView,
  Text as ComposeText,
} from '@expo/ui/jetpack-compose';
import {
  Button,
  ContextMenu,
  Host,
  Image,
  Menu,
  RNHostView as SwiftRNHostView,
} from '@expo/ui/swift-ui';
import {
  accessibilityLabel,
  buttonStyle,
  contentShape,
  frame,
  menuIndicator,
  menuStyle,
  shapes,
} from '@expo/ui/swift-ui/modifiers';
import { useState, type ReactElement } from 'react';
import { Platform, View } from 'react-native';

import { IconButton } from '@/components/ui/IconButton';
import { minTouchSize } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';

type VehicleActions = {
  vehicleName: string;
  onEdit: () => void;
  onRemove: () => void;
};

type VehicleMenuProps = VehicleActions & {
  /** Android: abre o menu por fora (toque longo no card). No iOS o toque longo usa o ContextMenu. */
  expanded?: boolean;
  onExpandedChange?: (expanded: boolean) => void;
};

/** Botão "⋯" do card: menu nativo no iOS (SwiftUI) e menu Material no Android (Compose). */
export function VehicleMenu(props: VehicleMenuProps) {
  return Platform.OS === 'ios' ? <IosMenu {...props} /> : <AndroidMenu {...props} />;
}

function IosMenu({ vehicleName, onEdit, onRemove }: VehicleMenuProps) {
  const { colors } = useTheme();

  // O View fica com o toque no sistema de respostas do RN; sem isso o Pressable do card
  // também recebe o toque e troca o veículo ativo junto com a abertura do menu.
  return (
    <View onStartShouldSetResponder={() => true}>
      <Host matchContents>
        {/* Rótulo próprio com contentShape: sem ele só o desenho do "⋯" recebe o toque,
            e um toque ao lado cai no card e troca o veículo ativo. */}
        <Menu
          label={
            <Image
              systemName="ellipsis"
              size={20}
              color={colors.primary}
              modifiers={[
                frame({ width: minTouchSize, height: minTouchSize }),
                contentShape(shapes.rectangle()),
              ]}
            />
          }
          modifiers={[
            menuStyle('button'),
            buttonStyle('plain'),
            menuIndicator('hidden'),
            accessibilityLabel(`Mais opções para ${vehicleName}`),
          ]}
        >
          <IosItems onEdit={onEdit} onRemove={onRemove} />
        </Menu>
      </Host>
    </View>
  );
}

function IosItems({ onEdit, onRemove }: Pick<VehicleActions, 'onEdit' | 'onRemove'>) {
  return (
    <>
      <Button label="Editar veículo" systemImage="pencil" onPress={onEdit} />
      <Button label="Remover veículo" systemImage="trash" role="destructive" onPress={onRemove} />
    </>
  );
}

/**
 * Toque longo no card. iOS: menu de contexto nativo com as mesmas ações do "⋯".
 * Android: devolve o card como está; o toque longo abre o menu do "⋯" (expanded).
 */
export function VehicleContextMenu({
  children,
  onEdit,
  onRemove,
}: VehicleActions & { children: ReactElement }) {
  // Dentro do RNHostView o card é medido sem largura definida e os flex: 1 seguem o texto.
  // Medimos a largura disponível aqui fora e fixamos no card.
  const [width, setWidth] = useState<number | null>(null);

  if (Platform.OS !== 'ios') return children;

  return (
    <View onLayout={(event) => setWidth(event.nativeEvent.layout.width)}>
      {width === null ? null : (
        <Host matchContents={{ vertical: true }}>
          <ContextMenu>
            <ContextMenu.Trigger>
              <SwiftRNHostView matchContents={{ vertical: true }}>
                <View style={{ width }}>{children}</View>
              </SwiftRNHostView>
            </ContextMenu.Trigger>
            <ContextMenu.Items>
              <IosItems onEdit={onEdit} onRemove={onRemove} />
            </ContextMenu.Items>
          </ContextMenu>
        </Host>
      )}
    </View>
  );
}

function AndroidMenu({
  vehicleName,
  onEdit,
  onRemove,
  expanded: expandedProp,
  onExpandedChange,
}: VehicleMenuProps) {
  const { colors } = useTheme();
  const [expandedState, setExpandedState] = useState(false);
  const expanded = expandedProp ?? expandedState;
  const setExpanded = onExpandedChange ?? setExpandedState;

  const choose = (action: () => void) => {
    setExpanded(false);
    action();
  };

  return (
    <ComposeHost matchContents>
      <DropdownMenu
        expanded={expanded}
        onDismissRequest={() => setExpanded(false)}
        color={colors.surface}
      >
        <DropdownMenu.Trigger>
          <RNHostView matchContents>
            <IconButton
              icon="more_horiz"
              accessibilityLabel={`Mais opções para ${vehicleName}`}
              onPress={() => setExpanded(true)}
            />
          </RNHostView>
        </DropdownMenu.Trigger>
        <DropdownMenu.Items>
          <DropdownMenuItem
            elementColors={{ textColor: colors.text }}
            onClick={() => choose(onEdit)}
          >
            <DropdownMenuItem.Text>
              <ComposeText>Editar veículo</ComposeText>
            </DropdownMenuItem.Text>
          </DropdownMenuItem>
          <DropdownMenuItem
            elementColors={{ textColor: colors.danger }}
            onClick={() => choose(onRemove)}
          >
            <DropdownMenuItem.Text>
              <ComposeText>Remover veículo</ComposeText>
            </DropdownMenuItem.Text>
          </DropdownMenuItem>
        </DropdownMenu.Items>
      </DropdownMenu>
    </ComposeHost>
  );
}
