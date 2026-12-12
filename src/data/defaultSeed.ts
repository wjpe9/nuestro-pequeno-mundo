import type { WorldData } from '../types/world';

export const HERO_LANTERN_IMAGE = '/src/assets/images/hero_christmas_lantern_1796660229546.jpg';
export const MEMORY_COFFEE_IMAGE = '/src/assets/images/memory_first_coffee_1796660229848.jpg';
export const MEMORY_WALK_IMAGE = '/src/assets/images/memory_winter_walk_1796660230112.jpg';
export const MEMORY_TREE_IMAGE = '/src/assets/images/memory_midnight_tree_1796660230113.jpg';
export const MEMORY_LETTERS_IMAGE = '/src/assets/images/memory_wax_letters_1796660230230.jpg';
export const SURPRISE_GIFT_IMAGE = '/src/assets/images/surprise_final_gift_1796660230794.jpg';

export const DEFAULT_WORLD_DATA: WorldData = {
  coupleNames: 'Tú y Yo',
  partnerName: 'Mi amor',
  creatorName: 'Quien te escribió esto',
  relationshipStartDate: '2024-12-07',
  couplePasscode: '',
  introSettings: {
    eyebrow: 'Invitación privada · Diciembre',
    title: 'Hay un pequeño lugar guardado solo para nosotros',
    subtitle:
      'Antes de que entres, preparé seis pequeños recuerdos que solo tú sabrás descifrar. Al final te espera algo que llevo días guardando.',
    mysteryQuote: '“No todas las puertas se abren con una llave; algunas se abren recordando.”',
    buttonLabel: 'Comenzar la aventura',
    heroImageUrl: HERO_LANTERN_IMAGE,
  },
  finalSurprise: {
    title: 'Lo lograste. Bienvenida a Nuestro Pequeño Mundo',
    subtitle: 'El invierno apenas comienza y este espacio ya es completamente tuyo',
    message:
      'Cada pregunta era una excusa para volver a caminar por lo que hemos construido. Desde hoy, este rincón queda abierto para guardar nuestras fotos, nuestros planes pendientes, cartas para días especiales y pequeños detalles pensados para ti.',
    imageUrl: SURPRISE_GIFT_IMAGE,
  },
  themeSettings: {
    activeThemeId: 'christmas',
    animationsEnabled: true,
    animationIntensity: 'suave',
    snowDensity: 36,
  },
  questions: [
    {
      id: 'q-1',
      prompt: 'Si tuvieras que volver a nuestra primera conversación larga, ¿qué teníamos frente a nosotros?',
      options: [
        'Dos tazas calientes mientras afuera hacía frío',
        'Un boleto de avión a punto de salir',
        'Una mesa llena de juegos de mesa',
      ],
      correctIndex: 0,
      hint: 'Pista: nuestras manos buscaban algo tibio para entrar en calor.',
      revealedTitle: 'El primer café sin prisa',
      revealedMessage:
        'Ese día el reloj dejó de importar. Me di cuenta de que contigo hasta el silencio se sentía cómodo.',
      revealedImage: MEMORY_COFFEE_IMAGE,
    },
    {
      id: 'q-2',
      prompt: '¿Qué detalle pequeño hace que un paseo nocturno contigo se vuelva inolvidable?',
      options: [
        'Buscar las luces cálidas del camino y caminar sin mirar el teléfono',
        'Correr para ver quién llega primero a la esquina',
        'Contar cuántos semáforos hay en la avenida',
      ],
      correctIndex: 0,
      hint: 'Pista: el ritmo lento y la luz tibia al caer la tarde.',
      revealedTitle: 'Caminar sin prisa bajo los faroles',
      revealedMessage:
        'Cambiaría cualquier gran plan por otra caminata tranquila tomando tu mano cuando baja la temperatura.',
      revealedImage: MEMORY_WALK_IMAGE,
    },
    {
      id: 'q-3',
      prompt: 'Acertijo: No hace ruido al caer, pinta de blanco los recuerdos de diciembre y siempre nos invita a abrigarnos más cerca. ¿Qué es?',
      options: [
        'La primera nieve del invierno',
        'Una carta sin remitente',
        'La melodía de una caja musical',
      ],
      correctIndex: 0,
      hint: 'Pista: cae del cielo en silencio y combina con una bufanda compartida.',
      revealedTitle: 'Diciembre a nuestra manera',
      revealedMessage:
        'Contigo esta época dejó de ser solo fechas en el calendario para convertirse en un refugio propio.',
      revealedImage: HERO_LANTERN_IMAGE,
    },
    {
      id: 'q-4',
      prompt: '¿Cómo nos gusta celebrar cuando queremos crear un ambiente acogedor en casa?',
      options: [
        'Luces cálidas suaves, buena música y tiempo sin interrupciones',
        'Todas las luces blancas encendidas al máximo',
        'Poner el televisor en silencio con noticias',
      ],
      correctIndex: 0,
      hint: 'Pista: la luz tenue siempre gana.',
      revealedTitle: 'Nuestra luz favorita',
      revealedMessage:
        'No necesitamos un gran escenario; basta con un rincón tranquilo, algo rico para compartir y tus risas.',
      revealedImage: MEMORY_TREE_IMAGE,
    },
    {
      id: 'q-5',
      prompt: '¿Qué prefiero guardarte cuando quiero decirte algo que dure más que un mensaje rápido?',
      options: [
        'Una carta escrita con calma para que la abras en el momento justo',
        'Una nota de voz de tres segundos',
        'Un recordatorio automático en el calendario',
      ],
      correctIndex: 0,
      hint: 'Pista: a veces lleva un sello especial y fecha para abrirse.',
      revealedTitle: 'Palabras que esperan su momento',
      revealedMessage:
        'Por eso dentro de este mundo dejé cartas listas para hoy y otras selladas para fechas futuras.',
      revealedImage: MEMORY_LETTERS_IMAGE,
    },
    {
      id: 'q-6',
      prompt: 'Último desafío: ¿Qué es lo mejor que todavía nos falta por vivir?',
      options: [
        'Todos los lugares, cenas espontáneas y días simples que aún están por venir',
        'Únicamente repetir exactamente lo del año pasado',
        'Dejar de hacer planes sorpresa',
      ],
      correctIndex: 0,
      hint: 'Pista: el futuro siempre tiene espacio para nuevas aventuras.',
      revealedTitle: 'Lo que viene por delante',
      revealedMessage:
        'Has desbloqueado la puerta final. Aquí comienza nuestro archivo vivo de recuerdos y próximos planes.',
      revealedImage: SURPRISE_GIFT_IMAGE,
    },
  ],
  memories: [
    {
      id: 'mem-1',
      title: 'Mañana de chocolate caliente',
      date: '2024-12-14',
      category: 'Invierno',
      description:
        'Afuera el vidrio estaba empañado por el frío, y adentro nos quedamos hablando hasta que se enfrió la segunda ronda.',
      imageUrl: MEMORY_COFFEE_IMAGE,
    },
    {
      id: 'mem-2',
      title: 'Sendero de faroles al atardecer',
      date: '2025-01-19',
      category: 'Especial',
      description:
        'Uno de esos paseos sin rumbo fijo donde cada esquina iluminada parecía puesta solo para la foto.',
      imageUrl: MEMORY_WALK_IMAGE,
    },
    {
      id: 'mem-3',
      title: 'Nuestra primera decoración de diciembre',
      date: '2025-12-06',
      category: 'Invierno',
      description:
        'Listones dorados, luces cálidas y la promesa de mantener siempre esta calma en casa.',
      imageUrl: MEMORY_TREE_IMAGE,
    },
    {
      id: 'mem-4',
      title: 'Sobres sellados para el futuro',
      date: '2026-11-22',
      category: 'Cotidiano',
      description:
        'Notas guardadas con calma para leer en días buenos, días largos y celebraciones especiales.',
      imageUrl: MEMORY_LETTERS_IMAGE,
    },
    {
      id: 'mem-5',
      title: 'La linterna de la ventana',
      date: '2026-12-01',
      category: 'Invierno',
      description:
        'El símbolo de este pequeño mundo: una luz cálida encendida esperando siempre tu regreso.',
      imageUrl: HERO_LANTERN_IMAGE,
    },
  ],
  importantDates: [
    {
      id: 'date-1',
      title: 'Nuestro aniversario',
      date: '2024-12-07',
      category: 'aniversario',
      recurring: true,
      note: 'El día en que decidimos caminar juntos y construir nuestra historia.',
    },
    {
      id: 'date-2',
      title: 'Nochebuena juntos',
      date: '2026-12-24',
      category: 'especial',
      recurring: true,
      note: 'Cena tranquila, luces cálidas y abrir la carta sellada de diciembre.',
    },
    {
      id: 'date-3',
      title: 'Fin de año y nuevos deseos',
      date: '2026-12-31',
      category: 'especial',
      recurring: true,
      note: 'Brindar por todo lo vivido y elegir nuevos destinos de nuestra lista.',
    },
    {
      id: 'date-4',
      title: 'Tu cumpleaños',
      date: '2026-04-18',
      category: 'cumpleanos',
      recurring: true,
      note: 'Un día entero dedicado a consentirte y celebrar quién eres.',
    },
    {
      id: 'date-5',
      title: 'Nuestro primer café de invierno',
      date: '2024-12-14',
      category: 'hito',
      recurring: false,
      note: 'La charla más larga y fácil que recuerdo.',
    },
  ],
  letters: [
    {
      id: 'let-1',
      title: 'Para cuando termines la aventura',
      sender: 'Con todo mi cariño',
      occasion: 'Bienvenida',
      preview: 'Si estás leyendo esto es porque descifraste cada pista de nuestra historia...',
      body: 'Amor,\n\nQuise regalarte algo distinto a un mensaje que se pierde entre chats. Este pequeño mundo es nuestro espacio privado para guardar lo que somos, lo que recordamos y todo lo que todavía queremos hacer juntos.\n\nNo importa si entras en un día alegre o después de una jornada cansada: aquí siempre habrá un recuerdo bonito, una palabra mía y algún plan nuevo esperándonos.\n\nGracias por hacer que lo cotidiano se sienta extraordinario.',
      writtenDate: '2026-12-07',
      isLocked: false,
    },
    {
      id: 'let-2',
      title: 'Lo que admiro de ti en los días simples',
      sender: 'Siempre tuyo',
      occasion: 'Para un día cualquiera',
      preview: 'A veces me quedo mirándote cuando estás concentrada o te ríes sin darte cuenta...',
      body: 'Hay una magia muy tranquila en la forma en que iluminas los lugares a los que llegas. Me encanta cómo cuidas los detalles pequeños, cómo me escuchas y cómo conviertes un plan sencillo en mi momento favorito de la semana.\n\nPrometo seguir cuidando nuestra complicidad con la misma ilusión del primer día.',
      writtenDate: '2026-12-03',
      isLocked: false,
    },
    {
      id: 'let-3',
      title: 'Carta de Nochebuena',
      sender: 'Tu cómplice de diciembre',
      occasion: 'Navidad',
      preview: 'Esta carta guarda un deseo especial para nuestra noche del 24 de diciembre.',
      body: 'Feliz Nochebuena, mi amor.\n\nSi ya se abrió este sobre significa que estamos en una de mis noches favoritas del año. Mi mejor regalo sigue siendo tenerte cerca, compartir mesa, risas y saber que nuestro pequeño mundo sigue creciendo.',
      writtenDate: '2026-12-05',
      isLocked: true,
      unlockDate: '2026-12-24',
      lockHint: 'Se desbloquea automáticamente el 24 de diciembre.',
    },
    {
      id: 'let-4',
      title: 'Cápsula para empezar el nuevo año',
      sender: 'Con ilusión',
      occasion: 'Año Nuevo',
      preview: 'Una promesa escrita antes de las doce campanadas.',
      body: 'Feliz año nuevo juntos.\n\nQue este año nos regale viajes improvisados, tardes de lluvia con café, metas cumplidas y la tranquilidad de seguir eligiéndonos todos los días.',
      writtenDate: '2026-12-06',
      isLocked: true,
      unlockDate: '2027-01-01',
      lockHint: 'Disponible a partir del 1 de enero de 2027.',
    },
  ],
  plans: [
    {
      id: 'plan-1',
      title: 'Noche de cine navideño con manta y chocolate caliente',
      category: 'actividad',
      note: 'Elegir dos películas clásicas y apagar las luces principales.',
      completed: false,
    },
    {
      id: 'plan-2',
      title: 'Escapada de fin de semana a la montaña',
      category: 'lugar',
      note: 'Buscar una cabaña acogedora con chimenea para despertar sin alarma.',
      completed: false,
    },
    {
      id: 'plan-3',
      title: 'Cocinar pasta casera desde cero juntos',
      category: 'experiencia',
      note: 'Música tranquila, vino o bebida favorita y nada de prisas.',
      completed: false,
    },
    {
      id: 'plan-4',
      title: 'Recorrido nocturno para ver las luces de diciembre',
      category: 'lugar',
      note: 'Ir bien abrigados y llevar algo caliente para el camino.',
      completed: true,
      completedAt: '2025-12-18',
    },
    {
      id: 'plan-5',
      title: 'Picnic al atardecer con lista de canciones nuestras',
      category: 'experiencia',
      note: 'Llevar cámara o tomar fotos instantáneas para la galería.',
      completed: false,
    },
  ],
  surpriseMessages: [
    {
      id: 'sur-1',
      title: 'Ábrelo cuando tengas un día largo',
      occasionLabel: 'Ánimo',
      message:
        'Respira hondo. Lo estás haciendo increíble, incluso en los días en que sientes que todo va muy rápido. Cuando quieras, aquí estoy para abrazarte y escuchar todo.',
    },
    {
      id: 'sur-2',
      title: 'Ábrelo si necesitas una sonrisa rápida',
      occasionLabel: 'Complicidad',
      message:
        'Recordatorio oficial de que eres mi persona favorita en el mundo entero y que vale un vale automático por tu postre preferido en nuestra próxima salida.',
    },
    {
      id: 'sur-3',
      title: 'Ábrelo antes de dormir',
      occasionLabel: 'Buenas noches',
      message:
        'Ojalá descanses bonito esta noche. Gracias por todo lo que compartimos hoy; mañana seguimos sumando momentos.',
    },
    {
      id: 'sur-4',
      title: 'Ábrelo cuando quieras elegir un plan hoy',
      occasionLabel: 'Espontáneo',
      message:
        'Baja a la Ruleta de Citas justo aquí debajo, gírala una vez y el resultado que salga es nuestro plan oficial para la próxima cita.',
    },
  ],
  rouletteOptions: [
    {
      id: 'rou-1',
      title: 'Maratón de película y cobija',
      description: 'Preparamos palomitas o chocolate caliente y vemos la película que tú elijas.',
      duration: '2 horas',
      category: 'En casa',
      active: true,
    },
    {
      id: 'rou-2',
      title: 'Caminata bajo las luces',
      description: 'Salimos a caminar tranquilos por una zona iluminada y conversamos sin prisa.',
      duration: '1.5 horas',
      category: 'Aire libre',
      active: true,
    },
    {
      id: 'rou-3',
      title: 'Cena especial sorpresa',
      description: 'Buscamos un restaurante acogedor o pedimos nuestra comida favorita con velas.',
      duration: '2 horas',
      category: 'Gastronomía',
      active: true,
    },
    {
      id: 'rou-4',
      title: 'Tarde de café y librería',
      description: 'Cada uno elige un libro o detalle para el otro mientras tomamos algo cálido.',
      duration: '2 horas',
      category: 'Paseo',
      active: true,
    },
    {
      id: 'rou-5',
      title: 'Sesión de fotos improvisada',
      description: 'Elegimos un rincón bonito de la ciudad y sumamos nuevas fotos a Nuestros Recuerdos.',
      duration: '1 hora',
      category: 'Recuerdo',
      active: true,
    },
    {
      id: 'rou-6',
      title: 'Noche de juegos y postres',
      description: 'Cartas, juegos de mesa o preguntas divertidas acompañados de algo dulce.',
      duration: '2 horas',
      category: 'Diversión',
      active: true,
    },
  ],
  calendarEntries: [
    {
      id: '2026-12-19',
      date: '2026-12-19',
      status: 'cita',
      reason: 'Cena tranquila y caminata para ver las luces navideñas juntos.',
      createdByRole: 'yo',
      createdByName: 'Osito',
      permissionStatus: 'pendiente',
      permissionNote: '',
      permissionBy: '',
      updatedAt: '2026-12-07T08:00:00.000Z',
    },
    {
      id: '2026-12-21',
      date: '2026-12-21',
      status: 'no-cita',
      reason: 'Tengo reunión familiar / cena pendiente en la noche.',
      createdByRole: 'ella',
      createdByName: 'Osita',
      permissionStatus: 'pendiente',
      permissionNote: '',
      permissionBy: '',
      updatedAt: '2026-12-07T08:00:00.000Z',
    },
  ],
  updatedAt: '2026-12-07T08:00:00.000Z',
};
