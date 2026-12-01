/* Testable business rules. No browser, AngularJS, or network dependencies. */
(function (root, factory) {
  var api = factory();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Logic = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';
  var DAY_MS = 86400000;
  var STATUSES = ['Open', 'In progress', 'Blocked', 'Resolved'];
  var REASONS = ['supplier', 'customs', 'capacity', 'data', 'other'];
  var ACTIONS = {
    supplier: 'Ask supplier for a recovery date',
    customs: 'Check missing customs documentation',
    capacity: 'Review alternate capacity',
    data: 'Correct the order record',
    other: 'Investigate and document root cause'
  };

  function toDay(value) {
    if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
    var parts = value.split('-').map(Number);
    var time = Date.UTC(parts[0], parts[1] - 1, parts[2]);
    var date = new Date(time);
    if (date.getUTCFullYear() !== parts[0] || date.getUTCMonth() + 1 !== parts[1] || date.getUTCDate() !== parts[2]) return null;
    return Math.floor(time / DAY_MS);
  }

  function formatDay(day) {
    return new Date(day * DAY_MS).toISOString().slice(0, 10);
  }

  function dateOffset(date, offset) {
    var day = toDay(date);
    return day === null ? null : formatDay(day + offset);
  }

  function daysBetween(from, to) {
    var start = toDay(from), end = toDay(to);
    return start === null || end === null ? null : end - start;
  }

  function isClosed(order) {
    return order.status === 'Resolved' || order.delivered === true;
  }

  function nextStep(order, risk, escalate) {
    if (risk === 'Data issue') return 'Correct missing or invalid date fields';
    if (isClosed(order)) return 'No action';
    if (escalate) return 'Escalate to owner\'s manager and log a recovery plan';
    if (order.status === 'Blocked') return 'Unblock dependency and record recovery action';
    if (risk === 'On track') return 'Monitor schedule';
    return ACTIONS[order.reason] || ACTIONS.other;
  }

  function assess(order, today) {
    var dueDelta = daysBetween(order.due, today);
    var updatedDelta = daysBetween(order.lastUpdate, today);
    var invalid = dueDelta === null || updatedDelta === null;
    var daysLate = isClosed(order) || invalid ? 0 : Math.max(0, dueDelta);
    var risk = 'On track';
    if (invalid) risk = 'Data issue';
    else if (daysLate > 0) risk = order.priority === 'P0' || daysLate > 7 ? 'High' : 'Medium';
    var escalate = risk === 'High' && updatedDelta > 2;
    return Object.assign({}, order, {
      daysLate: daysLate,
      silentDays: updatedDelta,
      risk: risk,
      escalate: escalate,
      nextStep: nextStep(order, risk, escalate)
    });
  }

  function windowOf(date, today) {
    var age = daysBetween(date, today);
    return age === null ? null : age >= 0 && age < 7 ? 'current' : age >= 7 && age < 14 ? 'previous' : null;
  }

  function activity(orders, today) {
    var result = {
      current: { opened: 0, resolved: 0, updates: 0 },
      previous: { opened: 0, resolved: 0, updates: 0 }
    };
    orders.forEach(function (o) {
      var w = windowOf(o.createdAt, today);
      if (w) result[w].opened++;
      (o.history || []).forEach(function (event) {
        var bucket = windowOf(event.date, today);
        if (!bucket) return;
        result[bucket].updates++;
        if (event.status === 'Resolved' && event.previousStatus !== 'Resolved') result[bucket].resolved++;
      });
    });
    return result;
  }

  function summarise(rows, today) {
    var active = rows.filter(function (o) { return !isClosed(o); });
    var late = active.filter(function (o) { return o.daysLate > 0; });
    var byReason = {};
    late.forEach(function (o) { byReason[o.reason] = (byReason[o.reason] || 0) + 1; });
    var top = Object.keys(byReason).sort(function (a, b) {
      return byReason[b] - byReason[a] || a.localeCompare(b);
    })[0];
    return {
      total: rows.length,
      active: active.length,
      late: late.length,
      high: late.filter(function (o) { return o.risk === 'High'; }).length,
      blocked: active.filter(function (o) { return o.status === 'Blocked'; }).length,
      resolved: rows.length - active.length,
      dataIssues: rows.filter(function (o) { return o.risk === 'Data issue'; }).length,
      escalations: active.filter(function (o) { return o.escalate; }),
      topReason: top || 'None',
      topCount: top ? byReason[top] : 0,
      activity: activity(rows, today)
    };
  }

  function editOrder(order, changes, today) {
    if (toDay(today) === null) throw new Error('A valid current date is required.');
    var status = changes.status;
    var owner = String(changes.owner || '').trim();
    var note = String(changes.note || '').trim();
    // Reject invalid/undefined model values rather than silently clearing ETA
    // or retaining the old due date when a text field fails validation.
    var has = Object.prototype.hasOwnProperty;
    if (has.call(changes, 'eta') && typeof changes.eta !== 'string') {
      throw new Error('Enter a valid recovery ETA or leave it blank.');
    }
    var eta = has.call(changes, 'eta') ? changes.eta.trim() : (order.eta || '');
    if (has.call(changes, 'due') && typeof changes.due !== 'string') {
      throw new Error('Enter a valid planned due date.');
    }
    var due = has.call(changes, 'due') ? changes.due.trim() : order.due;
    var reason = changes.reason;
    if (STATUSES.indexOf(status) === -1) throw new Error('Choose a valid status.');
    if (owner.length < 2 || owner.length > 80) throw new Error('Enter an owner (2–80 characters).');
    if (note.length < 5 || note.length > 500) throw new Error('Describe the action taken (5–500 characters).');
    if (eta && toDay(eta) === null) throw new Error('Enter a valid recovery ETA.');
    if (toDay(due) === null) throw new Error('Enter a valid planned due date.');
    if (REASONS.indexOf(reason) === -1) throw new Error('Choose a valid delay reason.');
    if (status !== 'Resolved' && order.delivered === true) throw new Error('Delivered orders cannot be reopened in this demo.');
    var history = Array.isArray(order.history) ? order.history.slice() : [];
    history.push({
      date: today,
      previousStatus: order.status || 'Open',
      status: status,
      owner: owner,
      action: note,
      previousDue: order.due,
      due: due,
      previousReason: order.reason,
      reason: reason,
      previousEta: order.eta || '',
      eta: eta
    });
    return Object.assign({}, order, {
      owner: owner, status: status, reason: reason, eta: eta, due: due,
      lastUpdate: today, resolvedAt: status === 'Resolved' ? today : null,
      history: history
    });
  }

  function report(rows, today) {
    var s = summarise(rows, today);
    var lines = [
      'ORDER EXCEPTION STATUS | ' + today,
      'Open orders: ' + s.active + ' | Late: ' + s.late + ' | High risk: ' + s.high +
        ' | Blocked: ' + s.blocked + ' | Needs escalation: ' + s.escalations.length,
      'Last 7 days: ' + s.activity.current.opened + ' created, ' +
        s.activity.current.resolved + ' resolved, ' + s.activity.current.updates + ' updates',
      'Previous 7 days: ' + s.activity.previous.opened + ' created, ' +
        s.activity.previous.resolved + ' resolved, ' + s.activity.previous.updates + ' updates',
      'Most common current delay reason: ' + s.topReason + ' (' + s.topCount + ')',
      '',
      'ESCALATIONS FOR HUMAN REVIEW'
    ];
    if (!s.escalations.length) lines.push('None currently flagged.');
    s.escalations.forEach(function (o) {
      lines.push('- ' + o.id + ' | ' + o.item + ' | ' + o.daysLate + ' days late | owner: ' + o.owner + ' | action: ' + o.nextStep);
    });
    lines.push('', 'Demo uses synthetic data and deterministic rules. Verify all actions before sending.');
    return lines.join('\n');
  }

  return {
    STATUSES: STATUSES, REASONS: REASONS,
    toDay: toDay, dateOffset: dateOffset, daysBetween: daysBetween,
    assess: assess, summarise: summarise, editOrder: editOrder, report: report
  };
});
