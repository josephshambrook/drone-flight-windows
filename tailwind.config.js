/** @type {import('tailwindcss').Config} */
export default {
	content: ['./src/**/*.{html,js,svelte,ts}'],
	darkMode: 'class',
	theme: {
		extend: {
			colors: {
				score: {
					good: '#22c55e',
					amber: '#f59e0b',
					bad: '#ef4444',
					nogo: '#374151'
				}
			},
			animation: {
				'slide-up': 'slideUp 0.3s ease-out',
				'fade-in': 'fadeIn 0.2s ease-out'
			},
			keyframes: {
				slideUp: {
					'0%': { transform: 'translateY(100%)' },
					'100%': { transform: 'translateY(0)' }
				},
				fadeIn: {
					'0%': { opacity: '0' },
					'100%': { opacity: '1' }
				}
			}
		}
	},
	plugins: []
};
