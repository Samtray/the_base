import React from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import {
  HiOutlineHome,
  HiOutlineUsers,
  HiOutlineArrowRightOnRectangle,
  HiOutlineArrowsRightLeft,
  HiOutlineCog6Tooth
} from 'react-icons/hi2'

export default function Sidebar() {
  const { logout } = useAuth()
  const location = useLocation()

  const navItems = [
    { path: '/', label: 'Inicio', icon: HiOutlineHome },
    { path: '/customers', label: 'Clientes', icon: HiOutlineUsers },
    { path: '/transactions', label: 'Transacciones', icon: HiOutlineArrowsRightLeft },
    { path: '/settings', label: 'Ajustes', icon: HiOutlineCog6Tooth }
  ]

  return (
    <aside className="sidebar">
      <div className="sidebar-brand">
        <img src="./TheBaseLogo.jpg" alt="The Base" className="sidebar-logo" />
        <span className="brand-text">The Base</span>
      </div>

      <nav className="sidebar-nav">
        {navItems.map(item => (
          <NavLink
            key={item.path}
            to={item.path}
            className={({ isActive }) =>
              `nav-item ${isActive && location.pathname === item.path ? 'active' : ''}`
            }
            end={item.path === '/'}
          >
            <item.icon className="nav-icon" />
            <span className="nav-label">{item.label}</span>
          </NavLink>
        ))}
      </nav>

      <div className="sidebar-footer">
        <button className="nav-item logout-btn" onClick={logout}>
          <HiOutlineArrowRightOnRectangle className="nav-icon" />
          <span className="nav-label">Cerrar Sesión</span>
        </button>
      </div>
    </aside>
  )
}
