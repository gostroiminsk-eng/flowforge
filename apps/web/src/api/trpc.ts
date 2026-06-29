import { createTRPCReact } from '@trpc/react-query';
import type { AppRouter } from '../../../api/src/trpc/router';

export const trpc = createTRPCReact<AppRouter>();

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001';

export function getTrpcClient() {
  return trpc.createClient({
    links: [
      {
        operation: () => 'subscription',
        forward() { return new Promise(() => {}); }
      },
      {
        operation({ operationName }) {
          const url = `${API_URL}/trpc/${operationName}`;
          return url;
        },
        forward(operation) {
          return new Promise((resolve) => {
            fetch(operation.input as string || url, {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${localStorage.getItem('token') || ''}`
              },
              body: JSON.stringify(operation)
            }).then(res => res.json()).then(resolve).catch(() => resolve(null));
          });
        }
      }
    ]
  });
}
