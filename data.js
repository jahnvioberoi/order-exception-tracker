/* Relative-date, synthetic fixtures keep the demo meaningful after 2026. */
(function (root) {
  'use strict';
  function makeDemoOrders(today) {
    var d = function (offset) { return Logic.dateOffset(today, offset); };
    var rows = [
      ['ORD-101', 'Rack frame', 'Asha', 'P0', -6, -5, 'supplier', 'Open', -9, ''],
      ['ORD-102', 'Power unit', 'Ben', 'P1', -3, -1, 'customs', 'In progress', -11, d(2)],
      ['ORD-103', 'Cable kit', 'Chen', 'P2', 7, -2, 'capacity', 'Open', -3, ''],
      ['ORD-104', 'Cooling fan', 'Divya', 'P1', -13, -7, 'supplier', 'Blocked', -18, d(3)],
      ['ORD-105', 'Sensor board', 'Evan', 'P0', -2, 0, 'capacity', 'In progress', -4, d(5)],
      ['ORD-106', 'Fastener set', 'Farah', 'P2', -4, -1, 'data', 'Open', -8, ''],
      ['ORD-107', 'Network card', 'Gita', 'P1', -11, -9, 'customs', 'Resolved', -15, ''],
      ['ORD-108', 'Switch module', 'Hana', 'P1', 4, -2, 'other', 'Open', -6, ''],
      ['ORD-109', 'Storage chassis', 'Ishaan', 'P0', -1, -1, 'supplier', 'Resolved', -5, '']
    ];
    return rows.map(function (r) {
      var status = r[7], resolved = status === 'Resolved';
      return {
        id: r[0], item: r[1], owner: r[2], priority: r[3],
        due: d(r[4]), lastUpdate: d(r[5]), reason: r[6],
        status: status, createdAt: d(r[8]), eta: r[9],
        delivered: false, resolvedAt: resolved ? d(r[5]) : null,
        history: resolved ? [{date: d(r[5]), previousStatus: 'In progress', status: 'Resolved', owner: r[2], action: 'Resolved exception after review', eta: ''}] : []
      };
    });
  }
  root.makeDemoOrders = makeDemoOrders;
})(typeof globalThis !== 'undefined' ? globalThis : this);
