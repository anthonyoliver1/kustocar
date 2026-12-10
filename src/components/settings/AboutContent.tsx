import { router } from "expo-router";
import { Image, Linking, StyleSheet, View } from "react-native";

import { Badge } from "@/components/ui/Badge";
import { Text } from "@/components/ui/Text";
import { appVersion, platformName, PORTFOLIO_URL } from "@/constants/appInfo";
import { spacing } from "@/theme/tokens";
import { useTheme } from "@/theme/useTheme";

/** Conteúdo de Sobre o app: a tela própria no celular e o painel de Ajustes na tela larga. */
export function AboutContent() {
  const { colors } = useTheme();

  return (
    <View style={styles.content}>
      <View style={styles.hero}>
        <Image
          source={require("../../../assets/icon/icon.png")}
          accessibilityLabel="Ícone do KustoCar"
          style={[styles.icon, { shadowColor: colors.primary }]}
        />
        <Text variant="title">KustoCar</Text>
        <Text style={styles.center}>
          Todos os gastos do seu carro, num só lugar.
        </Text>
      </View>

      <Text color="textMuted" style={styles.center}>
        Registre abastecimentos, manutenções, seguro, IPVA e licenciamento de
        um ou mais veículos. Acompanhe o consumo, o custo por km e receba
        lembretes antes de cada vencimento.
      </Text>

      <View style={styles.footer}>
        <View style={styles.meta}>
          <Text variant="caption" color="textMuted">
            Versão{" "}
            <Text
              variant="caption"
              color="text"
              accessibilityRole="button"
              accessibilityHint="Abre o histórico de versões"
              onPress={() => router.push("/versions")}
            >
              {appVersion}
            </Text>{" "}
            · {platformName}
          </Text>
          <Badge tone="warning" label="Beta" />
        </View>
        <Text variant="caption" color="textMuted">
          Desenvolvido por{" "}
          <Text
            variant="caption"
            color="primary"
            accessibilityRole="link"
            onPress={() => void Linking.openURL(PORTFOLIO_URL)}
          >
            Anthony Oliveira
          </Text>
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: spacing.xxxl
  },
  hero: {
    alignItems: "center",
    gap: spacing.md,
    marginTop: spacing.xxxl
  },
  icon: {
    width: 112,
    height: 112,
    borderRadius: 26,
    shadowOpacity: 0.35,
    shadowRadius: 16,
    shadowOffset: {
      width: 0,
      height: 12
    },
  },
  center: {
    textAlign: "center"
  },
  meta: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm
  },
  footer: {
    marginTop: spacing.xxl,
    alignItems: "center",
    gap: 2
  },
});
