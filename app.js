angular.module('tracker', []).controller('Main', function () {
  var vm = this;
  vm.today = '2026-12-01'; // fixed so the demo gives the same result every time
  vm.filter = '';
  vm.orders = window.ORDERS;

  vm.refresh = function () {
    vm.rows = vm.orders.map(function (o) { return Logic.assess(o, vm.today); });
    vm.rows.sort(function (a, b) { return b.escalate - a.escalate || b.daysLate - a.daysLate; });
    vm.summary = Logic.summarise(vm.rows);
  };

  vm.matches = function (row) { return !vm.filter || row.risk === vm.filter; };

  vm.markUpdated = function (row) {
    vm.orders.forEach(function (o) { if (o.id === row.id) o.lastUpdate = vm.today; });
    vm.refresh();
  };

  vm.refresh();
});
