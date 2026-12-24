import { QueryClient } from '@tanstack/react-query';

// Las consultas y los cambios se intentan siempre, aunque no haya internet.
//   Android: leen la copia local y guardan en la cola.
//   Web: fallan al momento con un aviso. El modo por defecto las dejaría "en pausa": la pantalla decía que no había
//   clientes, y un fiado repetido se enviaba dos veces al volver la conexión.
const networkMode = 'always';

export const queryClientInstance = new QueryClient({
	defaultOptions: {
		queries: {
			refetchOnWindowFocus: false,
			refetchOnReconnect: true, // con networkMode "always" viene apagado
			// Un reintento para un corte momentáneo. Sin conexión no hay nada que esperar.
			retry: (failures) => failures < 1 && navigator.onLine !== false,
			networkMode,
		},
		mutations: { networkMode },
	},
});
