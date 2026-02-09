// Templates System - FASE 3
import type { Template, TemplateFile } from '../types'

// ==================== DASHBOARD BÁSICO ====================
const basicDashboardFiles: TemplateFile[] = [
  {
    path: 'App.tsx',
    content: `import { useState } from 'react'

export default function App() {
  const [activeTab, setActiveTab] = useState('overview')

  return (
    <div className="min-h-screen bg-gray-900 text-white">
      {/* Sidebar */}
      <aside className="fixed left-0 top-0 h-full w-64 bg-gray-800 p-4">
        <h1 className="text-xl font-bold mb-8">Dashboard</h1>
        <nav className="space-y-2">
          {['overview', 'analytics', 'settings'].map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={\`w-full text-left px-4 py-2 rounded \${
                activeTab === tab ? 'bg-blue-600' : 'hover:bg-gray-700'
              }\`}
            >
              {tab.charAt(0).toUpperCase() + tab.slice(1)}
            </button>
          ))}
        </nav>
      </aside>

      {/* Main Content */}
      <main className="ml-64 p-8">
        <h2 className="text-2xl font-bold mb-6 capitalize">{activeTab}</h2>
        <div className="grid grid-cols-3 gap-6">
          {[1, 2, 3].map((i) => (
            <div key={i} className="bg-gray-800 rounded-lg p-6">
              <h3 className="text-lg font-semibold">Card {i}</h3>
              <p className="text-gray-400 mt-2">Content for card {i}</p>
            </div>
          ))}
        </div>
      </main>
    </div>
  )
}`
  },
  {
    path: 'styles.css',
    content: `@tailwind base;
@tailwind components;
@tailwind utilities;

body {
  font-family: system-ui, -apple-system, sans-serif;
  margin: 0;
  padding: 0;
}`
  }
]

// ==================== BLOG ====================
const blogFiles: TemplateFile[] = [
  {
    path: 'App.tsx',
    content: `import { useState } from 'react'

const posts = [
  { id: 1, title: 'Introducción a React', excerpt: 'Aprende los fundamentos de React...', date: '2024-01-15', author: 'María García' },
  { id: 2, title: 'TypeScript para Principiantes', excerpt: 'Guía completa de TypeScript...', date: '2024-01-10', author: 'Carlos López' },
  { id: 3, title: 'CSS Moderno con Tailwind', excerpt: 'Domina Tailwind CSS en tu proyecto...', date: '2024-01-05', author: 'Ana Martínez' },
]

export default function App() {
  const [selectedPost, setSelectedPost] = useState<number | null>(null)

  return (
    <div className="min-h-screen bg-gray-900 text-white">
      {/* Header */}
      <header className="border-b border-gray-800 px-8 py-4">
        <div className="max-w-4xl mx-auto flex justify-between items-center">
          <h1 className="text-2xl font-bold text-blue-400">Mi Blog</h1>
          <nav className="space-x-6">
            <a href="#" className="hover:text-blue-400">Inicio</a>
            <a href="#" className="hover:text-blue-400">Sobre mí</a>
            <a href="#" className="hover:text-blue-400">Contacto</a>
          </nav>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-4xl mx-auto py-12 px-8">
        <h2 className="text-3xl font-bold mb-8">Últimos Posts</h2>
        <div className="space-y-8">
          {posts.map((post) => (
            <article 
              key={post.id} 
              className="bg-gray-800 rounded-lg p-6 cursor-pointer hover:bg-gray-750 transition"
              onClick={() => setSelectedPost(post.id)}
            >
              <div className="flex justify-between items-start mb-4">
                <h3 className="text-xl font-semibold text-blue-400">{post.title}</h3>
                <span className="text-sm text-gray-500">{post.date}</span>
              </div>
              <p className="text-gray-400 mb-4">{post.excerpt}</p>
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 bg-blue-600 rounded-full flex items-center justify-center">
                  {post.author[0]}
                </div>
                <span className="text-sm text-gray-500">{post.author}</span>
              </div>
            </article>
          ))}
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-gray-800 px-8 py-6 mt-12">
        <div className="max-w-4xl mx-auto text-center text-gray-500">
          © 2024 Mi Blog. Todos los derechos reservados.
        </div>
      </footer>
    </div>
  )
}`
  },
  {
    path: 'styles.css',
    content: `@tailwind base;
@tailwind components;
@tailwind utilities;

body {
  font-family: 'Inter', system-ui, sans-serif;
  margin: 0;
  padding: 0;
}

.bg-gray-750 {
  background-color: #374151;
}`
  }
]

// ==================== LANDING PAGE ====================
const landingPageFiles: TemplateFile[] = [
  {
    path: 'App.tsx',
    content: `import { useState } from 'react'

const features = [
  { icon: '🚀', title: 'Rápido', description: 'Rendimiento optimizado para tu negocio' },
  { icon: '🔒', title: 'Seguro', description: 'Protección de datos de nivel empresarial' },
  { icon: '📱', title: 'Responsive', description: 'Funciona perfectamente en cualquier dispositivo' },
  { icon: '🎨', title: 'Personalizable', description: 'Adapta todo a tu marca' },
]

export default function App() {
  const [email, setEmail] = useState('')

  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-900 to-gray-800 text-white">
      {/* Navbar */}
      <nav className="px-8 py-4 flex justify-between items-center max-w-6xl mx-auto">
        <span className="text-2xl font-bold text-blue-400">TuMarca</span>
        <div className="space-x-6">
          <a href="#features" className="hover:text-blue-400">Características</a>
          <a href="#contact" className="hover:text-blue-400">Contacto</a>
          <button className="bg-blue-600 px-4 py-2 rounded-lg hover:bg-blue-700">
            Empezar
          </button>
        </div>
      </nav>

      {/* Hero */}
      <section className="px-8 py-24 max-w-6xl mx-auto text-center">
        <h1 className="text-5xl font-bold mb-6">
          La solución que tu negocio necesita
        </h1>
        <p className="text-xl text-gray-400 mb-8 max-w-2xl mx-auto">
          Transforma tu empresa con nuestra plataforma líder en el mercado. 
          Simple, potente y lista para escalar.
        </p>
        <div className="flex gap-4 justify-center">
          <button className="bg-blue-600 px-8 py-3 rounded-lg text-lg font-semibold hover:bg-blue-700">
            Prueba Gratis
          </button>
          <button className="border border-gray-600 px-8 py-3 rounded-lg text-lg hover:bg-gray-800">
            Ver Demo
          </button>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="px-8 py-24 bg-gray-800/50">
        <div className="max-w-6xl mx-auto">
          <h2 className="text-3xl font-bold text-center mb-12">Características</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
            {features.map((feature, i) => (
              <div key={i} className="text-center p-6 bg-gray-800 rounded-xl">
                <div className="text-4xl mb-4">{feature.icon}</div>
                <h3 className="text-lg font-semibold mb-2">{feature.title}</h3>
                <p className="text-gray-400 text-sm">{feature.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Contact */}
      <section id="contact" className="px-8 py-24 max-w-6xl mx-auto">
        <div className="bg-gradient-to-r from-blue-600 to-purple-600 rounded-2xl p-12 text-center">
          <h2 className="text-3xl font-bold mb-4">¿Listo para empezar?</h2>
          <p className="text-lg mb-8 opacity-90">Únete a miles de empresas que ya confían en nosotros</p>
          <div className="flex gap-4 justify-center max-w-md mx-auto">
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="tu@email.com"
              className="flex-1 px-4 py-3 rounded-lg bg-white/20 placeholder-white/60 focus:outline-none focus:ring-2 focus:ring-white"
            />
            <button className="bg-white text-blue-600 px-6 py-3 rounded-lg font-semibold hover:bg-gray-100">
              Suscribirse
            </button>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="px-8 py-8 border-t border-gray-800">
        <div className="max-w-6xl mx-auto text-center text-gray-500">
          © 2024 TuMarca. Todos los derechos reservados.
        </div>
      </footer>
    </div>
  )
}`
  },
  {
    path: 'styles.css',
    content: `@tailwind base;
@tailwind components;
@tailwind utilities;

body {
  font-family: 'Inter', system-ui, sans-serif;
  margin: 0;
  padding: 0;
}`
  }
]

// ==================== E-COMMERCE ====================
const ecommerceFiles: TemplateFile[] = [
  {
    path: 'App.tsx',
    content: `import { useState } from 'react'

interface Product {
  id: number
  name: string
  price: number
  image: string
  category: string
}

const products: Product[] = [
  { id: 1, name: 'Camiseta Premium', price: 29.99, image: '👕', category: 'Ropa' },
  { id: 2, name: 'Zapatillas Sport', price: 89.99, image: '👟', category: 'Calzado' },
  { id: 3, name: 'Reloj Inteligente', price: 199.99, image: '⌚', category: 'Tech' },
  { id: 4, name: 'Mochila Urban', price: 49.99, image: '🎒', category: 'Accesorios' },
  { id: 5, name: 'Gafas de Sol', price: 79.99, image: '🕶️', category: 'Accesorios' },
  { id: 6, name: 'Auriculares Pro', price: 149.99, image: '🎧', category: 'Tech' },
]

export default function App() {
  const [cart, setCart] = useState<Product[]>([])
  const [showCart, setShowCart] = useState(false)
  const [filter, setFilter] = useState('Todos')

  const categories = ['Todos', ...new Set(products.map(p => p.category))]
  
  const filteredProducts = filter === 'Todos' 
    ? products 
    : products.filter(p => p.category === filter)

  const addToCart = (product: Product) => {
    setCart([...cart, product])
  }

  const removeFromCart = (index: number) => {
    setCart(cart.filter((_, i) => i !== index))
  }

  const total = cart.reduce((sum, p) => sum + p.price, 0)

  return (
    <div className="min-h-screen bg-gray-900 text-white">
      {/* Header */}
      <header className="bg-gray-800 px-8 py-4 sticky top-0 z-10">
        <div className="max-w-6xl mx-auto flex justify-between items-center">
          <h1 className="text-2xl font-bold text-blue-400">TiendaOnline</h1>
          <div className="flex items-center gap-6">
            <input
              type="search"
              placeholder="Buscar productos..."
              className="bg-gray-700 px-4 py-2 rounded-lg w-64 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <button 
              onClick={() => setShowCart(!showCart)}
              className="relative bg-blue-600 px-4 py-2 rounded-lg hover:bg-blue-700"
            >
              🛒 Carrito
              {cart.length > 0 && (
                <span className="absolute -top-2 -right-2 bg-red-500 text-xs w-5 h-5 rounded-full flex items-center justify-center">
                  {cart.length}
                </span>
              )}
            </button>
          </div>
        </div>
      </header>

      <div className="max-w-6xl mx-auto px-8 py-8 flex gap-8">
        {/* Sidebar */}
        <aside className="w-48 flex-shrink-0">
          <h3 className="font-semibold mb-4">Categorías</h3>
          <div className="space-y-2">
            {categories.map(cat => (
              <button
                key={cat}
                onClick={() => setFilter(cat)}
                className={\`w-full text-left px-3 py-2 rounded \${
                  filter === cat ? 'bg-blue-600' : 'hover:bg-gray-800'
                }\`}
              >
                {cat}
              </button>
            ))}
          </div>
        </aside>

        {/* Products Grid */}
        <main className="flex-1">
          <h2 className="text-2xl font-bold mb-6">Productos</h2>
          <div className="grid grid-cols-3 gap-6">
            {filteredProducts.map(product => (
              <div key={product.id} className="bg-gray-800 rounded-xl p-4 hover:ring-2 hover:ring-blue-500 transition">
                <div className="text-6xl text-center py-8 bg-gray-700 rounded-lg mb-4">
                  {product.image}
                </div>
                <h3 className="font-semibold">{product.name}</h3>
                <p className="text-gray-400 text-sm mb-2">{product.category}</p>
                <div className="flex justify-between items-center">
                  <span className="text-xl font-bold text-blue-400">\${product.price}</span>
                  <button
                    onClick={() => addToCart(product)}
                    className="bg-blue-600 px-3 py-1 rounded hover:bg-blue-700"
                  >
                    Añadir
                  </button>
                </div>
              </div>
            ))}
          </div>
        </main>
      </div>

      {/* Cart Sidebar */}
      {showCart && (
        <div className="fixed right-0 top-0 h-full w-80 bg-gray-800 shadow-xl p-6 z-20">
          <div className="flex justify-between items-center mb-6">
            <h3 className="text-xl font-bold">Tu Carrito</h3>
            <button onClick={() => setShowCart(false)} className="text-gray-400 hover:text-white">✕</button>
          </div>
          {cart.length === 0 ? (
            <p className="text-gray-400">El carrito está vacío</p>
          ) : (
            <>
              <div className="space-y-4 mb-6">
                {cart.map((item, i) => (
                  <div key={i} className="flex justify-between items-center bg-gray-700 p-3 rounded">
                    <div>
                      <span className="mr-2">{item.image}</span>
                      <span>{item.name}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span>\${item.price}</span>
                      <button onClick={() => removeFromCart(i)} className="text-red-400 hover:text-red-300">✕</button>
                    </div>
                  </div>
                ))}
              </div>
              <div className="border-t border-gray-700 pt-4">
                <div className="flex justify-between text-xl font-bold mb-4">
                  <span>Total:</span>
                  <span className="text-blue-400">\${total.toFixed(2)}</span>
                </div>
                <button className="w-full bg-green-600 py-3 rounded-lg font-semibold hover:bg-green-700">
                  Finalizar Compra
                </button>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  )
}`
  },
  {
    path: 'styles.css',
    content: `@tailwind base;
@tailwind components;
@tailwind utilities;

body {
  font-family: 'Inter', system-ui, sans-serif;
  margin: 0;
  padding: 0;
}`
  }
]

// ==================== TEMPLATES COLLECTION ====================
export const templates: Template[] = [
  {
    id: 'empty',
    name: 'Proyecto Vacío',
    description: 'Comienza desde cero con un proyecto limpio',
    icon: '📄',
    category: 'Básico',
    files: []
  },
  {
    id: 'dashboard',
    name: 'Dashboard',
    description: 'Panel de administración con sidebar y cards',
    icon: '📊',
    category: 'Aplicación',
    files: basicDashboardFiles
  },
  {
    id: 'blog',
    name: 'Blog',
    description: 'Blog personal con posts y navegación',
    icon: '📝',
    category: 'Contenido',
    files: blogFiles
  },
  {
    id: 'landing',
    name: 'Landing Page',
    description: 'Página de aterrizaje con hero, features y CTA',
    icon: '🚀',
    category: 'Marketing',
    files: landingPageFiles
  },
  {
    id: 'ecommerce',
    name: 'E-commerce',
    description: 'Tienda online con productos y carrito',
    icon: '🛒',
    category: 'Comercio',
    files: ecommerceFiles
  }
]

// Helper functions
export function getTemplateById(id: string): Template | undefined {
  return templates.find(t => t.id === id)
}

export function cloneTemplate(templateId: string): TemplateFile[] {
  const template = getTemplateById(templateId)
  return template?.files ? [...template.files] : []
}

export function getTemplatesByCategory(): Record<string, Template[]> {
  const result: Record<string, Template[]> = {}
  for (const template of templates) {
    const category = template.category || 'Otros'
    if (!result[category]) result[category] = []
    result[category].push(template)
  }
  return result
}
