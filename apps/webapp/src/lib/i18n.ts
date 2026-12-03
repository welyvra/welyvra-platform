export const LOCALES = ['en', 'es'] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = 'en';
export const LOCALE_COOKIE = 'welyvra_locale';

export function isLocale(value: unknown): value is Locale {
  return LOCALES.some((l) => l === value);
}

/** The English text is the key, so a missing translation is a type error, not a blank label. */
const es = {
  // Layout
  'Skip to content': 'Saltar al contenido',
  'Sign out': 'Cerrar sesión',
  'Pre-alpha. Testnet only.': 'Pre-alfa. Solo testnet.',
  'Payments move. Records match.': 'Los pagos se mueven. Los registros coinciden.',
  Main: 'Principal',
  Language: 'Idioma',
  Filter: 'Filtro',
  'Loading…': 'Cargando…',
  'Something went wrong': 'Algo salió mal',
  'The API could not be reached or returned an error. No data was changed.':
    'No se pudo contactar la API o devolvió un error. No se modificó ningún dato.',
  'Try again': 'Intentar de nuevo',
  'Not found': 'No encontrado',
  'This item does not exist or belongs to another organization.':
    'Este elemento no existe o pertenece a otra organización.',

  // Navigation and page titles
  Overview: 'Resumen',
  Deposits: 'Depósitos',
  Customers: 'Clientes',
  'Deposit addresses': 'Direcciones de depósito',
  Reconciliation: 'Conciliación',
  Cases: 'Casos',
  'Audit log': 'Registro de auditoría',
  Settings: 'Configuración',

  // Login
  'Sign in': 'Iniciar sesión',
  'Paste an API key. It is stored in an httpOnly cookie on this server and never sent to your browser scripts.':
    'Pega una clave de API. Se guarda en una cookie httpOnly en este servidor y nunca se envía a los scripts del navegador.',
  'That does not look like a Welyvra API key.': 'Eso no parece una clave de API de Welyvra.',
  'Your key was rejected. Sign in again.': 'Tu clave fue rechazada. Inicia sesión de nuevo.',
  'API key': 'Clave de API',
  Continue: 'Continuar',

  // Overview
  'Recent deposits': 'Depósitos recientes',
  'last 100': 'últimos 100',
  'need a customer': 'necesitan un cliente',
  'Last reconciliation': 'Última conciliación',
  '{count} matched': '{count} conciliados',
  never: 'nunca',
  Ingestion: 'Ingesta',
  'The ingestion worker has not run yet.': 'El proceso de ingesta aún no se ha ejecutado.',
  ledger: 'ledger',
  'in sync': 'sincronizado',
  'gap detected': 'brecha detectada',
  'No open cases.': 'No hay casos abiertos.',

  // Deposits
  'Every deposit to your receiving accounts, newest first.':
    'Todos los depósitos a tus cuentas receptoras, del más reciente al más antiguo.',
  All: 'Todos',
  Attributed: 'Atribuidos',
  Unattributed: 'Sin atribuir',
  'No deposits yet': 'Aún no hay depósitos',
  'Deposits appear here once the ingestion worker sees payments to a registered receiving account.':
    'Los depósitos aparecen aquí cuando el proceso de ingesta detecta pagos a una cuenta receptora registrada.',
  Status: 'Estado',
  Customer: 'Cliente',
  'Routing key': 'Clave de enrutamiento',
  Amount: 'Monto',
  Transaction: 'Transacción',
  'Ledger time': 'Hora del ledger',
  none: 'ninguna',

  // Customers
  'Customers and the routing keys (memo, M or W muxed ID) that identify their deposits.':
    'Clientes y las claves de enrutamiento (memo, ID muxed M o W) que identifican sus depósitos.',
  'No customers yet': 'Aún no hay clientes',
  'Create one above or through the API (POST /v1/customers).':
    'Crea uno arriba o mediante la API (POST /v1/customers).',
  Reference: 'Referencia',
  Name: 'Nombre',
  'Routing keys': 'Claves de enrutamiento',
  'Your reference': 'Tu referencia',
  'Name (optional)': 'Nombre (opcional)',
  'Create customer': 'Crear cliente',
  'Customer created': 'Cliente creado',

  // Deposit addresses
  'One shared account, one address per customer: W for smart accounts, M for classic accounts. They hold no balance of their own; funds settle in the shared account.':
    'Una cuenta compartida, una dirección por cliente: W para cuentas inteligentes, M para cuentas clásicas. No tienen saldo propio; los fondos se liquidan en la cuenta compartida.',
  '{account} ({kind} address)': '{account} (dirección {kind})',
  'No deposit addresses yet': 'Aún no hay direcciones de depósito',
  'Register a receiving account in Settings, create a customer, then issue an address.':
    'Registra una cuenta receptora en Configuración, crea un cliente y luego emite una dirección.',
  Account: 'Cuenta',
  Address: 'Dirección',
  'Routing ID': 'ID de enrutamiento',
  'Receiving account': 'Cuenta receptora',
  'Issue address': 'Emitir dirección',
  'Deposit address ready': 'Dirección de depósito lista',
  'Select a customer': 'Selecciona un cliente',

  // Reconciliation
  'On-chain deposits compared with your internal records. Runs are deterministic and safe to repeat.':
    'Depósitos on-chain comparados con tus registros internos. Las ejecuciones son deterministas y se pueden repetir sin riesgo.',
  'No runs yet': 'Aún no hay ejecuciones',
  'Send internal records (POST /v1/internal-records), then run a reconciliation.':
    'Envía registros internos (POST /v1/internal-records) y luego ejecuta una conciliación.',
  'Reconciliation runs': 'Ejecuciones de conciliación',
  When: 'Cuándo',
  By: 'Por',
  Matched: 'Conciliados',
  'Missing internal': 'Falta interno',
  'Missing on-chain': 'Falta on-chain',
  'Reconciliation run': 'Ejecución de conciliación',
  '{date} · by {actor}': '{date} · por {actor}',
  Results: 'Resultados',
  Deposit: 'Depósito',
  Detail: 'Detalle',
  'Running…': 'Ejecutando…',
  'Run reconciliation': 'Ejecutar conciliación',
  'Reconciliation completed': 'Conciliación completada',

  // Cases
  'Exception cases': 'Casos de excepción',
  'Unattributed deposits and reconciliation discrepancies. Every change is recorded with who, when and why.':
    'Depósitos sin atribuir y discrepancias de conciliación. Cada cambio queda registrado con quién, cuándo y por qué.',
  'No cases': 'No hay casos',
  'Nothing needs attention with this filter.': 'Nada requiere atención con este filtro.',
  Case: 'Caso',
  Opened: 'Abierto',
  'Opened {date}': 'Abierto el {date}',
  'Deposit attributed. A new ledger entry was recorded and this case is resolved.':
    'Depósito atribuido. Se registró un nuevo asiento contable y este caso está resuelto.',
  'Case updated.': 'Caso actualizado.',
  From: 'Origen',
  History: 'Historial',
  'by {actor}': 'por {actor}',
  'Attribute to a customer': 'Atribuir a un cliente',
  'Creates a new ledger entry and resolves this case. Nothing existing is edited.':
    'Crea un nuevo asiento contable y resuelve este caso. No se edita nada existente.',
  'Change status': 'Cambiar estado',
  'Reason (recorded in the audit log)': 'Motivo (se guarda en el registro de auditoría)',
  'e.g. customer sent the receipt': 'p. ej. el cliente envió el comprobante',
  'Attribute deposit': 'Atribuir depósito',
  'Deposit attributed': 'Depósito atribuido',
  'This case is closed.': 'Este caso está cerrado.',
  'New status': 'Nuevo estado',
  Reason: 'Motivo',
  'Update case': 'Actualizar caso',
  'Case updated': 'Caso actualizado',
  'Unattributed deposit': 'Depósito sin atribuir',
  'Missing in internal records': 'Falta en los registros internos',
  'Amount mismatch': 'Monto no coincide',
  'Customer mismatch': 'Cliente no coincide',

  // Audit log
  'Append-only record of every change: who, what and when.':
    'Registro inmutable de cada cambio: quién, qué y cuándo.',
  'No entries yet': 'Aún no hay entradas',
  Actor: 'Actor',
  Action: 'Acción',
  Subject: 'Objeto',

  // Settings
  'Receiving accounts and ingestion status. API keys and webhooks are managed through the API (admin role).':
    'Cuentas receptoras y estado de la ingesta. Las claves de API y los webhooks se gestionan mediante la API (rol admin).',
  'Receiving accounts': 'Cuentas receptoras',
  "None yet. Register the account that receives your customers' payments.":
    'Aún no hay ninguna. Registra la cuenta que recibe los pagos de tus clientes.',
  Unnamed: 'Sin nombre',
  'Ingestion streams': 'Flujos de ingesta',
  'The worker has not run yet.': 'El proceso aún no se ha ejecutado.',
  'Ledger {ledger} · updated {date}': 'Ledger {ledger} · actualizado {date}',
  'Testnet account (G… or C…)': 'Cuenta de testnet (G… o C…)',
  'Label (optional)': 'Etiqueta (opcional)',
  'Register account': 'Registrar cuenta',
  'Account registered': 'Cuenta registrada',

  // Money flow, deposit details and comparison
  Copy: 'Copiar',
  Copied: 'Copiado',
  Close: 'Cerrar',
  'Other customers': 'Otros clientes',
  'The lines show the newest {count} deposits.':
    'Las líneas muestran los {count} depósitos más recientes.',
  '1 deposit needs a customer.': '1 depósito necesita un cliente.',
  '{count} deposits need a customer.': '{count} depósitos necesitan un cliente.',
  'No deposits yet.': 'Aún no hay depósitos.',
  'Every deposit has a customer, but some cases are open.':
    'Todos los depósitos tienen cliente, pero hay casos abiertos.',
  'Every deposit has a customer.': 'Todos los depósitos tienen cliente.',
  'Find its owner': 'Encontrar al dueño',
  'How deposits reach their owners': 'Cómo llegan los depósitos a sus dueños',
  'Needs attention': 'Requiere atención',
  'See all open cases': 'Ver todos los casos abiertos',
  'See what is missing': 'Ver qué falta',
  'Received on-chain': 'Recibido on-chain',
  'Ledger {ledger}, {date}': 'Ledger {ledger}, {date}',
  'Attributed to {customer}': 'Atribuido a {customer}',
  'No customer found': 'No se encontró cliente',
  'Assigned by a person. The reason is in the audit log.':
    'Asignado por una persona. El motivo está en el registro de auditoría.',
  'Open the case': 'Abrir el caso',
  'Posted to the ledger': 'Registrado en el libro contable',
  'Credited to the customer with a balanced entry.':
    'Acreditado al cliente con un asiento balanceado.',
  'Held in the unattributed account until it has an owner.':
    'Se mantiene en la cuenta sin atribuir hasta que tenga dueño.',
  'Compared with your records': 'Comparado con tus registros',
  'Not reconciled yet': 'Aún sin conciliar',
  'Run a reconciliation to compare it.': 'Ejecuta una conciliación para compararlo.',
  Evidence: 'Evidencia',
  'Token contract': 'Contrato del token',
  Event: 'Evento',
  'View on Stellar Expert': 'Ver en Stellar Expert',
  '{date}, by {actor}': '{date}, por {actor}',
  'On-chain': 'On-chain',
  'Your records': 'Tus registros',
  'No deposit': 'Sin depósito',
  'Deposit of {amount}': 'Depósito de {amount}',
  'No record': 'Sin registro',
  'Another customer': 'Otro cliente',
  'There was nothing to compare.': 'No había nada que comparar.',
  '{matched} of {total} match': '{matched} de {total} coinciden',
  'Compare both sides of the latest run': 'Comparar ambos lados de la última ejecución',

  'Where deposits, records and exceptions stand right now.':
    'El estado actual de los depósitos, registros y excepciones.',
  'Open cases': 'Casos abiertos',
  Outcome: 'Resultado',
  'Internal record': 'Registro interno',
  Updated: 'Actualizado',

  // Values the API returns
  all: 'todos',
  open: 'abierto',
  investigating: 'en investigación',
  resolved: 'resuelto',
  dismissed: 'descartado',
  attributed: 'atribuido',
  unattributed: 'sin atribuir',
  matched: 'conciliado',
  'amount mismatch': 'monto no coincide',
  'customer mismatch': 'cliente no coincide',
  'missing internal': 'falta interno',
  'missing onchain': 'falta on-chain',
  'no routing key': 'sin clave de enrutamiento',
  'unknown routing key {key}': 'clave de enrutamiento desconocida {key}',
  detected: 'detectado',
  'on-chain {onchain}, internal {internal}': 'on-chain {onchain}, interno {internal}',
} as const;

export type MessageKey = keyof typeof es;
export type Params = Record<string, string | number>;

export function translate(locale: Locale, key: MessageKey, params: Params = {}): string {
  const message: string = locale === 'es' ? es[key] : key;
  return message.replace(/\{(\w+)\}/g, (placeholder, name: string) =>
    String(params[name] ?? placeholder),
  );
}

/** For values that come from the API (statuses, outcomes): unknown values are shown unchanged. */
export function translateValue(locale: Locale, value: string): string {
  return Object.hasOwn(es, value) ? translate(locale, value as MessageKey) : value;
}

export function translator(locale: Locale) {
  return {
    locale,
    t: (key: MessageKey, params?: Params) => translate(locale, key, params),
    tv: (value: string) => translateValue(locale, value),
  };
}
