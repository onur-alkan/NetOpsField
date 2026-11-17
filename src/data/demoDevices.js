const demoDevices = [
  {
    id: 'sw-lab-01',
    name: 'SW-LAB-01',
    type: 'Switch',
    brand: 'Cisco',
    model: 'Catalyst 2960',
    managementIp: '192.168.10.2',
    location: 'Ağ Laboratuvarı',
    rack: 'R01',
    status: 'Aktif',
    qrCode: 'NETOPS:SW-LAB-01',
    ports: [
      {
        number: 1,
        vlan: '10',
        mode: 'Access',
        endpoint: 'PC-LAB-01',
      },
      {
        number: 2,
        vlan: '10',
        mode: 'Access',
        endpoint: 'PC-LAB-02',
      },
      {
        number: 18,
        vlan: '20',
        mode: 'Access',
        endpoint: 'PC-LAB-18',
      },
      {
        number: 24,
        vlan: '10,20',
        mode: 'Trunk',
        endpoint: 'RTR-LAB-01',
      },
    ],
  },
  {
    id: 'ap-lab-01',
    name: 'AP-LAB-01',
    type: 'Access Point',
    brand: 'Ubiquiti',
    model: 'UniFi AP',
    managementIp: '192.168.10.10',
    location: 'Ağ Laboratuvarı',
    rack: 'Tavan',
    status: 'Aktif',
    qrCode: 'NETOPS:AP-LAB-01',
    ports: [],
  },
  {
    id: 'rtr-lab-01',
    name: 'RTR-LAB-01',
    type: 'Router',
    brand: 'MikroTik',
    model: 'hEX',
    managementIp: '192.168.10.1',
    location: 'Sistem Odası',
    rack: 'R01',
    status: 'Aktif',
    qrCode: 'NETOPS:RTR-LAB-01',
    ports: [],
  },
];


export default demoDevices;
