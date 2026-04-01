import { useState, useRef, useMemo, use, useEffect } from 'react'
import Editor from '@monaco-editor/react'
import * as Y from 'yjs'
import { MonacoBinding } from 'y-monaco'
import { SocketIOProvider } from 'y-socket.io'

function App() {
  const editorRef = useRef(null)
  const [userName, setUserName] = useState(() => {
    return new URLSearchParams(window.location.search).get('user') || ''
  })
  const [users, setUsers] = useState([])

  const ydoc = useMemo(() => new Y.Doc(), [])
  const yText = useMemo(() => ydoc.getText('monaco'), [ydoc])

  const handleMount = (editor) => {
    editorRef.current = editor

    const monacoBinding = new MonacoBinding(yText, editorRef.current.getModel(), new Set([editorRef.current]))
  }

  useEffect(() => {
    if (userName) {
      const provider = new SocketIOProvider('http://localhost:3000', 'monaco', ydoc, {
        autoConnect: true,
      })
      provider.awareness.setLocalStateField('user', {
        name: userName,
        color: '#' + Math.floor(Math.random() * 16777215).toString(16),
      })

      const states = Array.from(provider.awareness.getStates().values())
      setUsers(states.filter(state => state && state.user && state.user.name).map(state => state.user))

      provider.awareness.on('change', () => {
        const states = Array.from(provider.awareness.getStates().values())
        setUsers(states.filter(state => state && state.user && state.user.name).map(state => state.user))
      })

      function handleBeforeUnload() {
        provider.awareness.setLocalStateField('user', null)
      }

      window.addEventListener('beforeunload', handleBeforeUnload)


      return () => {
        provider.disconnect()
        window.removeEventListener('beforeunload', handleBeforeUnload)
      }

    }
  }, [userName])



  const handleJoin = (e) => {
    e.preventDefault()

    const name = e.target.userName.value
    setUserName(name)

    window.history.pushState({}, '', `?user=${name}`)
  }

  if (!userName) {
    return (
      <main className='h-screen w-full bg-gray-950 text-white flex gap-4 p-4 items-center justify-center'>
        <form className='flex flex-col gap-4' onSubmit={handleJoin}>
          <input
            className='p-2 rounded-lg bg-gray-800 text-white'
            type="text"
            placeholder="Enter your Username"
            name='userName'
          />
          <button className='p-2 rounded-lg bg-gray-800 text-white' type="submit">Join</button>
        </form>
      </main>
    )
  }

  return (
    <main className='h-screen w-full bg-gray-950 text-white flex gap-4 p-4'>
      <aside className='h-full w-1/4 bg-amber-50 rounded-lg'>
        <h2 className='text-xl font-bold p-4 border-b border-gray-300 text-black'>Users</h2>
        <ul className='p-4 flex flex-col gap-2 text-black'>
          {users.map((user, index) => {
            const isCurrentUser = user.name === userName;
            return (
              <li
                key={index}
                className={`flex items-center gap-2 p-2 rounded-lg bg-gray-800 text-white`}
              >
                <span
                  className='w-3 h-3 rounded-full border border-white'
                  style={{ backgroundColor: user.color }}
                ></span>
                {user.name}
                {isCurrentUser && <span className='text-xs'>(You)</span>}
              </li>
            );
          })}
        </ul>
      </aside>
      <section className='w-3/4 bg-neutral-800 rounded-lg overflow-hidden'>
        <Editor
          height="100%"
          defaultLanguage="javascript"
          defaultValue="// some comment"
          theme='vs-dark'
          onMount={handleMount}
        />
      </section>
    </main>
  )
}

export default App
