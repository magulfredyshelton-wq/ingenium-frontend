import {
  IconApple,
  IconBolt,
  IconBook,
  IconBriefcase,
  IconBuildingBridge,
  IconBuildingSkyscraper,
  IconCalculator,
  IconCode,
  IconCoin,
  IconDeviceDesktop,
  IconDental,
  IconDna,
  IconDots,
  IconHeartbeat,
  IconNetwork,
  IconPill,
  IconSchool,
  IconScale,
  IconStethoscope,
  IconTool,
  IconUsers,
  type Icon,
} from "@tabler/icons-react";

// A ordem importa: as regras específicas vêm antes das gerais
const rules: [string[], Icon][] = [
  [["rede"], IconNetwork],
  [["informatica"], IconDeviceDesktop],
  [["programacao"], IconCode],
  [["civil", "construcao"], IconBuildingBridge],
  [["lectric", "letric"], IconBolt],
  [["financeira", "financas"], IconCoin],
  [["contabilidade"], IconCalculator],
  [["recursos humanos"], IconUsers],
  [["medicina"], IconStethoscope],
  [["enfermagem"], IconHeartbeat],
  [["estomatologia"], IconDental],
  [["farmacia"], IconPill],
  [["biologia"], IconDna],
  [["nutricao"], IconApple],
  [["gestao"], IconBriefcase],
  [["engenharia", "tecnologia"], IconTool],
  [["saude"], IconHeartbeat],
  [["juridica", "sociais"], IconScale],
  [["educacao", "humanidade"], IconSchool],
  [["outras"], IconDots],
];

export function getCourseIcon(name: string) {
  // tira acentos e põe em minúsculas: "Informática" -> "informatica"
  const n = name.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const Found = rules.find(([keys]) => keys.some((k) => n.includes(k)))?.[1] ?? IconBook;
  return <Found size={18} className="text-primary" />;
}

export const studentIcon = <IconSchool size={18} className="text-primary" />;
export const companyIcon = <IconBuildingSkyscraper size={18} className="text-primary" />;