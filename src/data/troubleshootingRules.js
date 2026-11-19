const troubleshootingRules = [
  {
    id: 'no-port-link',
    title: 'Portta bağlantı yok',
    startStepId: 'p1',
    steps: {
      p1: {
        id: 'p1',
        question: 'Ethernet kablosu bağlı mı?',
        yesNext: { type: 'step', id: 'p2' },
        noNext: { type: 'result', id: 'p-cable' },
      },
      p2: {
        id: 'p2',
        question: 'Link LED yanıyor mu?',
        yesNext: { type: 'step', id: 'p5' },
        noNext: { type: 'step', id: 'p3' },
      },
      p3: {
        id: 'p3',
        question: 'Alternatif kablo denendi mi?',
        yesNext: { type: 'step', id: 'p4' },
        noNext: { type: 'result', id: 'p-alt-cable' },
      },
      p4: {
        id: 'p4',
        question: 'Alternatif portta bağlantı sağlandı mı?',
        yesNext: { type: 'result', id: 'p-port-fault' },
        noNext: { type: 'step', id: 'p5' },
      },
      p5: {
        id: 'p5',
        question: 'VLAN / uplink bilgileri kontrol edildi mi?',
        yesNext: { type: 'result', id: 'p-further' },
        noNext: { type: 'result', id: 'p-vlan' },
      },
    },
    results: {
      'p-cable': {
        id: 'p-cable',
        title: 'Kablo bağlantısı kontrolü',
        description:
          'Olası neden: Ethernet kablosu takılı değil veya gevşek olabilir.',
        recommendation:
          'Kablonun her iki uçta da sağlam takılı olduğunun kontrol edilmesi önerilir.',
      },
      'p-alt-cable': {
        id: 'p-alt-cable',
        title: 'Alternatif kablo denemesi',
        description:
          'Olası neden: Mevcut kabloda kopukluk veya temas sorunu olabilir.',
        recommendation:
          'Başka bir Ethernet kablosu ile doğrulama önerilir.',
      },
      'p-port-fault': {
        id: 'p-port-fault',
        title: 'Fiziksel port sorunu olasılığı',
        description:
          'Olası neden: Kullanılan portta fiziksel bir arıza olabilir.',
        recommendation:
          'İlgili portun işaretlenmesi ve teknik ekibe bildirilmesi önerilir.',
      },
      'p-vlan': {
        id: 'p-vlan',
        title: 'VLAN / uplink doğrulaması',
        description:
          'Olası neden: Port VLAN ataması veya uplink yapılandırması uyumsuz olabilir.',
        recommendation:
          'Cihazdaki Port / VLAN bilgilerinin dokümantasyonla karşılaştırılarak doğrulanması önerilir.',
      },
      'p-further': {
        id: 'p-further',
        title: 'İleri teknik inceleme',
        description:
          'Temel fiziksel ve dokümantasyon kontrolleri tamamlanmış görünüyor.',
        recommendation:
          'Daha ayrıntılı teknik inceleme yapılması önerilir. Uygulama canlı ağ ölçümü yapmaz.',
      },
    },
  },
  {
    id: 'no-network-access',
    title: 'Ağ erişimi yok',
    startStepId: 'n1',
    steps: {
      n1: {
        id: 'n1',
        question: 'Fiziksel link (LED/bağlantı) aktif görünüyor mu?',
        yesNext: { type: 'step', id: 'n2' },
        noNext: { type: 'result', id: 'n-physical' },
      },
      n2: {
        id: 'n2',
        question: 'IP yapılandırması kontrol edildi mi?',
        yesNext: { type: 'step', id: 'n3' },
        noNext: { type: 'result', id: 'n-ip' },
      },
      n3: {
        id: 'n3',
        question: 'Gateway erişilebilir görünüyor mu?',
        yesNext: { type: 'step', id: 'n4' },
        noNext: { type: 'result', id: 'n-gateway' },
      },
      n4: {
        id: 'n4',
        question: 'VLAN / uplink dokümantasyonu doğrulandı mı?',
        yesNext: { type: 'result', id: 'n-further' },
        noNext: { type: 'result', id: 'n-vlan' },
      },
    },
    results: {
      'n-physical': {
        id: 'n-physical',
        title: 'Fiziksel bağlantı kontrolü',
        description:
          'Olası neden: Fiziksel link kurulmamış olabilir.',
        recommendation:
          'Kablo, port ve link LED durumunun kontrol edilmesi önerilir.',
      },
      'n-ip': {
        id: 'n-ip',
        title: 'IP yapılandırması kontrolü',
        description:
          'Olası neden: IP adresi, alt ağ maskesi veya DHCP ayarı hatalı olabilir.',
        recommendation:
          'Uç cihazın IP yapılandırmasının doğrulanması önerilir.',
      },
      'n-gateway': {
        id: 'n-gateway',
        title: 'Gateway kontrolü',
        description:
          'Olası neden: Varsayılan ağ geçidine erişim sağlanamıyor olabilir.',
        recommendation:
          'Gateway adresinin doğrulanması ve erişim denemesinin tekrarlanması önerilir.',
      },
      'n-vlan': {
        id: 'n-vlan',
        title: 'VLAN / uplink dokümantasyonu',
        description:
          'Olası neden: VLAN veya uplink bilgisi dokümantasyonla uyuşmuyor olabilir.',
        recommendation:
          'Port / VLAN ve uplink kayıtlarının kontrol edilmesi önerilir.',
      },
      'n-further': {
        id: 'n-further',
        title: 'İleri ağ incelemesi',
        description:
          'Temel bağlantı ve yapılandırma kontrolleri tamamlanmış görünüyor.',
        recommendation:
          'Daha ayrıntılı ağ incelemesi yapılması önerilir. Uygulama canlı ölçüm yapmaz.',
      },
    },
  },
  {
    id: 'device-no-power',
    title: 'Cihaz açılmıyor',
    startStepId: 'd1',
    steps: {
      d1: {
        id: 'd1',
        question: 'Güç kablosu takılı mı?',
        yesNext: { type: 'step', id: 'd2' },
        noNext: { type: 'result', id: 'd-power-cable' },
      },
      d2: {
        id: 'd2',
        question: 'Prizde elektrik var mı?',
        yesNext: { type: 'step', id: 'd3' },
        noNext: { type: 'result', id: 'd-outlet' },
      },
      d3: {
        id: 'd3',
        question: 'Güç adaptörü / PSU kontrol edildi mi?',
        yesNext: { type: 'step', id: 'd4' },
        noNext: { type: 'result', id: 'd-psu' },
      },
      d4: {
        id: 'd4',
        question: 'Cihazda güç göstergesi yanıyor mu?',
        yesNext: { type: 'result', id: 'd-further' },
        noNext: { type: 'result', id: 'd-indicator' },
      },
    },
    results: {
      'd-power-cable': {
        id: 'd-power-cable',
        title: 'Güç kablosu kontrolü',
        description:
          'Olası neden: Güç kablosu takılı değil veya gevşek olabilir.',
        recommendation:
          'Güç kablosunun her iki uçta da sağlam bağlandığının kontrol edilmesi önerilir.',
      },
      'd-outlet': {
        id: 'd-outlet',
        title: 'Priz / elektrik kontrolü',
        description:
          'Olası neden: Prizde elektrik olmayabilir.',
        recommendation:
          'Prizin çalıştığının doğrulanması veya alternatif bir priz denenmesi önerilir.',
      },
      'd-psu': {
        id: 'd-psu',
        title: 'Güç adaptörü / PSU kontrolü',
        description:
          'Olası neden: Adaptör veya güç kaynağı arızalı olabilir.',
        recommendation:
          'Adaptör/PSU durumunun kontrol edilmesi önerilir.',
      },
      'd-indicator': {
        id: 'd-indicator',
        title: 'Güç göstergesi yok',
        description:
          'Olası neden: Cihaz güç alamıyor veya dahili bir güç sorunu olabilir.',
        recommendation:
          'Cihazın işaretlenmesi ve teknik destek birimine bildirilmesi önerilir.',
      },
      'd-further': {
        id: 'd-further',
        title: 'İleri donanım incelemesi',
        description:
          'Güç bağlantısı ve gösterge kontrolleri tamamlanmış görünüyor.',
        recommendation:
          'Daha ayrıntılı donanım incelemesi yapılması önerilir.',
      },
    },
  },
  {
    id: 'uplink-problem',
    title: 'Uplink problemi',
    startStepId: 'u1',
    steps: {
      u1: {
        id: 'u1',
        question: 'Uplink kablosu bağlı mı?',
        yesNext: { type: 'step', id: 'u2' },
        noNext: { type: 'result', id: 'u-cable' },
      },
      u2: {
        id: 'u2',
        question: 'Uplink portunda link durumu aktif görünüyor mu?',
        yesNext: { type: 'step', id: 'u4' },
        noNext: { type: 'step', id: 'u3' },
      },
      u3: {
        id: 'u3',
        question: 'Alternatif uplink kablosu denendi mi?',
        yesNext: { type: 'step', id: 'u4' },
        noNext: { type: 'result', id: 'u-alt-cable' },
      },
      u4: {
        id: 'u4',
        question: 'Trunk / VLAN dokümantasyonu kontrol edildi mi?',
        yesNext: { type: 'result', id: 'u-further' },
        noNext: { type: 'result', id: 'u-trunk' },
      },
    },
    results: {
      'u-cable': {
        id: 'u-cable',
        title: 'Uplink kablosu kontrolü',
        description:
          'Olası neden: Uplink kablosu takılı değil veya gevşek olabilir.',
        recommendation:
          'Uplink kablosunun her iki cihazda da sağlam bağlandığının kontrol edilmesi önerilir.',
      },
      'u-alt-cable': {
        id: 'u-alt-cable',
        title: 'Alternatif uplink kablosu',
        description:
          'Olası neden: Mevcut uplink kablosunda sorun olabilir.',
        recommendation:
          'Alternatif bir kablo ile doğrulama önerilir.',
      },
      'u-trunk': {
        id: 'u-trunk',
        title: 'Trunk / VLAN dokümantasyonu',
        description:
          'Olası neden: Trunk veya VLAN ayarları dokümantasyonla uyumsuz olabilir.',
        recommendation:
          'Trunk/VLAN kayıtlarının kontrol edilmesi önerilir.',
      },
      'u-further': {
        id: 'u-further',
        title: 'İleri uplink incelemesi',
        description:
          'Temel uplink kontrolleri tamamlanmış görünüyor.',
        recommendation:
          'Daha ayrıntılı uplink incelemesi yapılması önerilir. Uygulama canlı ölçüm yapmaz.',
      },
    },
  },
];

export function getFaultTypes() {
  return troubleshootingRules.map((rule) => ({
    id: rule.id,
    title: rule.title,
  }));
}

export function getFaultTypeById(faultTypeId) {
  return troubleshootingRules.find((rule) => rule.id === faultTypeId) || null;
}

export default troubleshootingRules;
