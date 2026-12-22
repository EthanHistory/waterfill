import { parseDay } from './dates';

/** 물이 좋은 이유. 초록을 확인한 논문만 넣고, 누구를 조사했는지와 한계를 함께 적는다. */
export type Fact = { title: string; text: string; note: string; source: string; url: string };
export const FACTS: Fact[] = [
  { title: '피부가 촉촉해져요', text: '하루 2L쯤을 한 달 동안 더 마시자 피부 겉과 속의 수분이 늘었어요. 평소 물을 적게 마시던 사람에게서 더 뚜렷했어요.',
    note: '건강한 여성 49명을 본 작은 연구예요.', source: 'Clinical, Cosmetic and Investigational Dermatology, 2015', url: 'https://doi.org/10.2147/CCID.S86822' },
  { title: '신장 결석이 덜 재발해요', text: '물을 많이 마신 쪽은 5년 동안 99명 중 12명, 그러지 않은 쪽은 100명 중 27명에게 결석이 다시 생겼어요.',
    note: '칼슘 결석을 한 번 겪은 사람들을 비교한 무작위 시험이에요.', source: 'The Journal of Urology, 1996', url: 'https://pubmed.ncbi.nlm.nih.gov/8583588/' },
  { title: '방광염이 줄어요', text: '하루 1.5L를 더 마신 여성은 1년 동안 방광염을 평균 1.7번, 그러지 않은 여성은 3.2번 겪었어요.',
    note: '물을 적게 마시고 방광염이 잦던 폐경 전 여성 140명의 무작위 시험이에요.', source: 'JAMA Internal Medicine, 2018', url: 'https://doi.org/10.1001/jamainternmed.2018.4204' },
  { title: '기분과 활력을 지켜줘요', text: '몸무게의 1.4%쯤만 수분이 빠져도 활력이 떨어지고 더 피곤했으며, 집중이 어렵고 머리가 아팠어요.',
    note: '젊은 여성 25명을 본 실험이에요. 인지 검사 점수는 대부분 그대로였어요.', source: 'The Journal of Nutrition, 2012', url: 'https://doi.org/10.3945/jn.111.142000' },
  { title: '집중하는 데 도움이 돼요', text: '연구 33편을 모아 보니 수분이 부족하면 주의력, 실행 기능, 몸의 협응이 떨어졌어요.',
    note: '전체 영향은 작았고, 몸무게의 2% 넘게 빠졌을 때 더 컸어요.', source: 'Medicine & Science in Sports & Exercise, 2018', url: 'https://doi.org/10.1249/MSS.0000000000001682' },
  { title: '두통이 있는 사람의 하루가 나아져요', text: '두통이 잦은 사람이 하루 1.5L를 더 마시자 삶의 질 점수가 올랐고, 47%가 많이 나아졌다고 느꼈어요(비교한 쪽은 25%).',
    note: '102명의 무작위 시험이에요. 두통이 있는 날의 수는 뚜렷하게 줄지 않았어요.', source: 'Family Practice, 2012', url: 'https://doi.org/10.1093/fampra/cmr112' },
  { title: '체중을 줄이는 데 도움이 돼요', text: '식사 조절을 하면서 끼니 전에 물 500ml를 마신 쪽이 12주 동안 약 2kg 더 빠졌어요.',
    note: '과체중이거나 비만인 55~75세 48명의 연구예요. 식사 조절을 함께 했어요.', source: 'Obesity, 2010', url: 'https://doi.org/10.1038/oby.2009.235' },
  { title: '화장실 가기가 편해져요', text: '식이섬유를 하루 25g 먹으면서 물을 2L 마신 쪽이 배변 횟수가 더 늘고 변비약은 더 줄었어요.',
    note: '만성 변비가 있는 117명의 무작위 시험이에요. 식이섬유를 함께 먹었어요.', source: 'Hepato-Gastroenterology, 1998', url: 'https://pubmed.ncbi.nlm.nih.gov/9684123/' },
  { title: '운동할 때 덜 지쳐요', text: '몸무게의 2% 이상 수분이 빠지면 오래 달리기 같은 지구력 운동의 기록이 떨어질 수 있어요.',
    note: '여러 연구를 정리한 리뷰예요. 순간적인 힘에 주는 영향은 작았어요.', source: 'Comprehensive Physiology, 2014', url: 'https://doi.org/10.1002/cphy.c130017' },
  { title: '건강하게 나이 드는 것과 이어져요', text: '중년에 혈중 나트륨이 높았던(수분이 부족하다는 신호) 사람은 25년 동안 만성질환이 생길 위험이 39% 높았어요.',
    note: '1만 5천여 명을 지켜본 관찰 연구라 물이 원인이라고 단정할 수는 없어요.', source: 'eBioMedicine, 2023', url: 'https://doi.org/10.1016/j.ebiom.2022.104404' },
];

/** 날마다 다음 이야기로 넘어간다. 같은 날은 언제 봐도 같다. */
export function factOf(day: string): Fact {
  const d = parseDay(day), n = Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5);
  return FACTS[((n % FACTS.length) + FACTS.length) % FACTS.length];
}
