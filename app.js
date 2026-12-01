/* UI adapter: business rules stay in logic.js for independent testing. */
angular.module('tracker', []).controller('Main', ['$window', '$timeout', function ($window, $timeout) {
  'use strict';
  var vm = this;
  var storage;
  try { storage = $window.localStorage; } catch (e) { storage = null; }

  function localToday() {
    var date = new Date();
    var pad = function (value) { return String(value).padStart(2, '0'); };
    return date.getFullYear() + '-' + pad(date.getMonth() + 1) + '-' + pad(date.getDate());
  }

  vm.today = localToday();
  vm.statuses = Logic.STATUSES;
  vm.reasons = Logic.REASONS;
  vm.riskLevels = ['High', 'Medium', 'On track', 'Data issue'];
  vm.riskFilter = '';
  vm.statusFilter = '';
  vm.query = '';
  vm.message = '';
  vm.error = '';
  vm.editingId = null;
  vm.reportOpen = false;
  vm.orders = Store.load(storage || {getItem: function () { return null; }}, function () {
    return makeDemoOrders(vm.today);
  });

  vm.refresh = function () {
    vm.rows = vm.orders.map(function (order) { return Logic.assess(order, vm.today); });
    var weight = {'Data issue': 5, 'High': 4, 'Medium': 2, 'On track': 1};
    vm.rows.sort(function (a, b) {
      return Number(b.escalate) - Number(a.escalate) ||
        (weight[b.risk] || 0) - (weight[a.risk] || 0) ||
        b.daysLate - a.daysLate || a.id.localeCompare(b.id);
    });
    vm.summary = Logic.summarise(vm.rows, vm.today);
    vm.reportText = Logic.report(vm.rows, vm.today);
  };

  vm.matches = function (row) {
    var text = [row.id, row.item, row.owner, row.reason, row.status].join(' ').toLowerCase();
    return (!vm.riskFilter || vm.riskFilter === row.risk) &&
      (!vm.statusFilter || vm.statusFilter === row.status) &&
      (!vm.query || text.indexOf(vm.query.toLowerCase()) !== -1);
  };

  vm.manage = function (row) {
    vm.error = '';
    vm.message = '';
    vm.editingId = row.id;
    vm.currentOrder = vm.orders.find(function (o) { return o.id === row.id; });
    $timeout(function () {
      var panel = $window.document.getElementById('edit-panel');
      if (panel) panel.scrollIntoView({behavior: 'smooth', block: 'start'});
    }, 0);
    vm.draft = {
      owner: row.owner, status: row.status || 'Open', reason: row.reason,
      eta: row.eta || '', due: row.due || '', note: ''
    };
  };

  vm.cancel = function () {
    vm.editingId = null;
    vm.error = '';
  };

  vm.save = function () {
    vm.error = '';
    vm.message = '';
    try {
      var next = Logic.editOrder(vm.currentOrder, vm.draft, vm.today);
      vm.orders = vm.orders.map(function (o) { return o.id === next.id ? next : o; });
      if (storage && Store.save(storage, vm.orders)) {
        vm.message = next.id + ' updated and saved in this browser.';
      } else {
        vm.message = next.id + ' updated for this session only. Browser storage is unavailable.';
      }
      vm.currentOrder = next;
      vm.editingId = null;
      vm.refresh();
    } catch (err) {
      vm.error = err.message || 'Unable to save the update.';
    }
  };

  vm.reset = function () {
    if (!$window.confirm('Reset all local changes and restore synthetic demo orders?')) return;
    vm.orders = makeDemoOrders(vm.today);
    if (storage) Store.reset(storage);
    vm.editingId = null;
    vm.error = '';
    vm.message = 'Demo data reset. Any locally saved updates were cleared.';
    vm.refresh();
  };

  vm.copyReport = function () {
    // Clipboard writes may not be available for file:// demos; provide an easy manual fallback.
    if ($window.navigator.clipboard && $window.isSecureContext) {
      $window.navigator.clipboard.writeText(vm.reportText).then(function () {
        $window.alert('Summary copied. Review before sharing.');
      }, function () { $window.prompt('Copy this summary:', vm.reportText); });
    } else {
      $window.prompt('Copy this summary:', vm.reportText);
    }
  };

  vm.refresh();
}]);
