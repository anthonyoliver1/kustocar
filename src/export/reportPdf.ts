import { File, Paths } from 'expo-file-system';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';

import type { ReportMonths, buildReport } from '@/domain/reports';
import { reportFileName, reportHtml } from '@/domain/reportHtml';

/**
 * PDF do relatório que está na tela (veículo e período) e a folha de compartilhamento do sistema.
 * O expo-print grava com nome aleatório no cache; renomeamos para um nome legível antes de compartilhar.
 */
export async function exportReportPdf(input: {
  vehicleLabel: string;
  months: ReportMonths;
  report: ReturnType<typeof buildReport>;
}) {
  const generatedAt = new Date();
  const { uri } = await Print.printToFileAsync({
    html: reportHtml({ ...input, generatedAt }),
    // Só o iOS usa; no Android a margem vem do @page do HTML.
    margins: { top: 36, right: 36, bottom: 36, left: 36 },
  });
  const file = new File(uri);
  const named = new File(
    Paths.cache,
    reportFileName(input.vehicleLabel, input.months, generatedAt),
  );
  file.moveSync(named, { overwrite: true });
  await Sharing.shareAsync(file.uri, {
    mimeType: 'application/pdf',
    UTI: 'com.adobe.pdf',
    dialogTitle: 'Exportar relatório',
  });
}
