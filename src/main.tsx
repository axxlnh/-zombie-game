import React from 'react'
import { createRoot } from 'react-dom/client'
import 'pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css'
import './styles.css'
import { routes } from './routes'

const router = { routes }
const host = window as Window & { __baze?: object }
host.__baze = { ...host.__baze, routes: router.routes }
const Screen = router.routes[0].Component
createRoot(document.getElementById('root')!).render(<Screen />)
