'use strict';
document.querySelector('#cityPicker').addEventListener('submit', event => {
  event.preventDefault();
  const destinations = {fukuoka:'./fukuoka.html',tokyo:'./tokyo.html',sapporo:'./sapporo.html',osaka:'./osaka.html',nagoya:'./nagoya.html',kyoto:'./kyoto.html',okinawa:'./okinawa.html',kumamoto:'./kumamoto.html'};
  const destination = destinations[document.querySelector('#city').value];
  if (destination) window.location.assign(destination);
});
