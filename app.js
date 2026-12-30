const store = {
  get() { try { return sessionStorage.getItem('rol') || 'admin'; } catch (e) { return 'admin'; } },
  set(v) { try { sessionStorage.setItem('rol', v); } catch (e) {} }
};
const rol = store.get();
const usuarios = [
  [1,'admin','Carlos Romero','admin'], [2,'lmartinez','Laura Martínez','operario'],
  [3,'jgarcia','Javier García','operario'], [4,'mlopez','María López','operario'],
  [5,'asanchez','Andrés Sánchez','operario'], [6,'pferrer','Paula Ferrer','admin'],
  [7,'dnavarro','Diego Navarro','operario']
];
const servicios = [
  [1,'Lavado exterior','Lavado a mano de carrocería, llantas y cristales',12],
  [2,'Lavado completo','Lavado exterior y limpieza interior',25],
  [3,'Limpieza de tapicería','Limpieza profunda de asientos y moquetas',60],
  [4,'Pulido de carrocería','Pulido y abrillantado de la pintura',90],
  [5,'Higienización','Desinfección del habitáculo con ozono',20]
];
const hace = d => { const f = new Date(); f.setDate(f.getDate() - d); return f; };
const iso = f => new Date(f - f.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
// [días atrás, servicio, matrícula, vendedor]
const ventas = [[0,2,'1234 KLM',1],[0,1,'5821 LBC',2],[0,4,'9043 JTR',3],[0,5,'3376 MNP',1],
  [1,3,'7712 KGD',4],[1,2,'2290 LXF',2],[2,1,'6658 HVS',3],[3,2,'4107 MBK',1],[5,4,'8834 JLW',4],[8,3,'1569 LDN',2]]
  .map((v, i) => ({ id: 110 - i, fecha: hace(v[0]), s: servicios[v[1] - 1], placa: v[2], vendedor: usuarios[v[3]][2] }));
const euros = n => n.toFixed(2).replace('.', ',') + ' €';
const aviso = (texto, url) => Swal.fire({ icon: 'success', title: '¡Éxito!', text: texto, timer: 1500, showConfirmButton: false })
  .then(() => { if (url) location.href = url; });
const idioma = { lengthMenu: 'Mostrando _MENU_ registros por página', zeroRecords: 'No se encuentran registros',
  info: 'Mostrando _START_ a _END_ de _TOTAL_ registros', infoEmpty: 'No se encuentran registros',
  infoFiltered: '(Filtrado de _MAX_ registros totales)', search: 'Buscar:', paginate: { next: 'Siguiente', previous: 'Anterior' } };

$(function () {
  const pagina = location.pathname.split('/').pop() || 'index.html';

  $('#login').on('submit', e => {
    e.preventDefault();
    const r = $('#user').val().trim().toLowerCase() === 'operario' ? 'operario' : 'admin';
    store.set(r);
    location.href = r === 'admin' ? 'admin.html' : 'ventas.html';
  });

  if ($('body').is('[data-nav]')) {
    const link = (url, t) => `<li class="nav-item ${pagina === url ? 'active' : ''}"><a class="nav-link" href="${url}">${t}</a></li>`;
    const admin = rol === 'admin';
    $('body').prepend(`<nav class="navbar navbar-light navbar-expand-sm fixed-top" style="background:#b2d1e7"><div class="container">
      <button class="navbar-toggler" data-toggle="collapse" data-target="#menu"><span class="navbar-toggler-icon"></span></button>
      <a class="navbar-brand" href="${admin ? 'admin.html' : 'ventas.html'}"><img src="assets/images/logo.svg" height="45" alt="Tecnicars"></a>
      <div class="collapse navbar-collapse" id="menu"><ul class="navbar-nav mr-auto">
      <li class="nav-item pr-5"><span class="nav-link font-weight-bold text-dark">${admin ? 'Carlos Romero' : 'Laura Martínez'}</span></li>
      ${admin ? link('usuarios.html', 'Usuarios') + link('servicios.html', 'Servicios') : ''}${link('ventas.html', 'Ventas')}
      </ul><a class="navbar-text" href="index.html"><i class="fas fa-sign-out-alt"></i> Cerrar Sesión</a></div></div></nav>`);
    if (!admin) $('.solo-admin').hide().prop('required', false).find('select').prop('required', false);
  }

  const acciones = (form, id) => `<a href="${form}?id=${id}" class="btn btn-sm btn-link" aria-label="Editar"><i class="fas fa-pencil-alt"></i></a>
    <button class="btn btn-sm btn-link text-danger borrar" aria-label="Eliminar"><i class="fas fa-trash"></i></button>`;
  const tabla = (sel, data, extra) => $(sel).DataTable(Object.assign({ data, language: idioma }, extra));

  tabla('#usersTable', usuarios.map(u => [...u, acciones('usuario-form.html', u[0])]));
  tabla('#serviciosTable', servicios.map(s => [s[0], s[1], s[2], acciones('servicio-form.html', s[0])]));

  $(document).on('click', '.borrar', () => {
    const que = pagina.startsWith('usuarios') ? 'usuario' : 'servicio';
    Swal.fire({ title: '¿Estás seguro?', text: `¿Deseas eliminar este ${que}?`, icon: 'warning', showCancelButton: true,
      confirmButtonText: 'Aceptar', cancelButtonText: 'Cancelar' })
      .then(r => { if (r.value) aviso(`El ${que} ha sido desactivado correctamente`); });
  });

  // Formularios de usuario y servicio (crear o editar)
  const id = Number(new URLSearchParams(location.search).get('id'));
  const form = $('form[data-ok]');
  if (form.length) {
    const que = form.data('ok');
    if (id) {
      $('#titulo').text('Editar ' + que);
      const u = usuarios[id - 1], s = servicios[id - 1];
      if (que === 'Usuario' && u) {
        $('#username').val(u[1]); $('#fullname').val(u[2]); $('#role').val(u[3]);
        $('#password').prop('required', false).attr('placeholder', 'Dejar en blanco para mantener la actual');
      }
      if (que === 'Servicio' && s) { $('#nombre').val(s[1]); $('#descripcion').val(s[2]); }
    }
    form.on('submit', e => { e.preventDefault(); aviso(`${que} ${id ? 'actualizado' : 'creado'} correctamente`, form.data('back')); });
  }

  // Ventas
  const hoy = iso(new Date()).slice(0, 10);
  if ($('#ventasTable').length) {
    const filas = dia => ventas.filter(v => !dia || iso(v.fecha).startsWith(dia)).map(v => [v.id,
      v.fecha.toLocaleDateString('es-ES', { day: '2-digit', month: '2-digit', year: 'numeric' }), v.s[1], v.placa, v.vendedor, euros(v.s[3]),
      '<a href="ticket.html" class="btn btn-sm" aria-label="Ver ticket"><i class="fas fa-file-invoice"></i></a>']);
    const t = tabla('#ventasTable', filas(hoy), { order: [[0, 'desc']] });
    $('#fecha').val(hoy).on('change', function () { t.clear().rows.add(filas(this.value)).draw(); });
  }

  // Panel
  const resumen = l => `<strong>Total Ventas:</strong> ${l.length}<br><strong>Importe Total:</strong> ${euros(l.reduce((a, v) => a + v.s[3], 0))}`;
  $('#dia').html(resumen(ventas.filter(v => iso(v.fecha).startsWith(hoy))));
  $('#mes').html(resumen(ventas.filter(v => iso(v.fecha).startsWith(hoy.slice(0, 7)))));
  $('#serv').html(`<strong>Total Servicios:</strong> ${servicios.length}`);
  $('#reportes').on('click', () => Swal.fire('Reportes', 'Disponible en la versión completa', 'info'));

  // Nueva venta
  servicios.forEach(s => $('#servicio').append(new Option(s[1], s[0])));
  usuarios.filter(u => u[3] === 'operario').forEach(u => $('#operario').append(new Option(u[2], u[0])));
  $('#servicio').on('change', function () { const s = servicios[this.value - 1]; if (s) $('#precio').val(s[3]); });
  $('#entrada').val(iso(new Date()));
  $('#salida').val(iso(new Date(Date.now() + 3600000)));
  $('#venta').on('submit', e => { e.preventDefault(); location.href = 'ticket.html'; });
  $('#nuevoServicio').on('submit', function (e) { e.preventDefault(); this.reset(); $('#modal').modal('hide'); aviso('Servicio creado exitosamente'); });

  $('#hoy').text(new Date().toLocaleDateString('es-ES'));
});
