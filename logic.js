// Pure business rules. No AngularJS here, so Node can test it.
(function (root) {
  var DAY = 24 * 60 * 60 * 1000;

  function daysBetween(from, to) {
    return Math.round((Date.parse(to) - Date.parse(from)) / DAY);
  }

  // Turn one order into an assessed order.
  function assess(order, today) {
    var daysLate = order.delivered ? 0 : Math.max(0, daysBetween(order.due, today));
    var risk = 'On track';
    if (daysLate > 0) {
      risk = (order.priority === 'P0' || daysLate > 7) ? 'High' : 'Medium';
    }
    // Escalate only high-risk items that nobody has updated for over 2 days.
    var silentDays = daysBetween(order.lastUpdate, today);
    var escalate = risk === 'High' && silentDays > 2;

    return Object.assign({}, order, {
      daysLate: daysLate,
      silentDays: silentDays,
      risk: risk,
      escalate: escalate,
      nextStep: nextStep(risk, escalate, order.reason)
    });
  }

  function nextStep(risk, escalate, reason) {
    if (risk === 'On track') return 'No action';
    if (escalate) return 'Escalate to owner\'s manager today';
    var actions = {
      supplier: 'Ask supplier for a recovery date',
      customs: 'Check missing customs documents',
      capacity: 'Review alternate capacity',
      data: 'Correct the order record'
    };
    return actions[reason] || 'Owner to identify root cause';
  }

  function summarise(orders) {
    var late = orders.filter(function (o) { return o.daysLate > 0; });
    var byReason = {};
    late.forEach(function (o) { byReason[o.reason] = (byReason[o.reason] || 0) + 1; });
    var top = Object.keys(byReason).sort(function (a, b) { return byReason[b] - byReason[a]; })[0];
    return {
      total: orders.length,
      late: late.length,
      high: late.filter(function (o) { return o.risk === 'High'; }).length,
      escalations: orders.filter(function (o) { return o.escalate; }),
      topReason: top || 'none',
      topCount: top ? byReason[top] : 0
    };
  }

  var api = { assess: assess, summarise: summarise };
  if (typeof module !== 'undefined') module.exports = api;
  else root.Logic = api;
})(this);
