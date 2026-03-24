import { NavLink } from 'react-router-dom';
import { 
  LayoutDashboard, 
  CalendarPlus, 
  Users, 
  ClipboardCheck, 
  LogOut,
  ShieldCheck 
} from 'lucide-react';

const Sidebar = ({ user, onLogout }) => {
  const isAdmin = user.role === 'Admin';

  const linkClass = ({ isActive }) => 
    `nav-link d-flex align-items-center gap-3 px-3 py-2 rounded-3 transition-all ${
      isActive ? 'text-white shadow-sm' : 'text-white'
    }`;

  const activeStyle = { 
    backgroundColor: 'rgba(129, 140, 248, 0.15)', 
    color: '#818cf8',
    borderLeft: '3px solid #c5a059' // Gold accent from your previous theme
  };

  return (
    <div className="d-flex flex-column flex-shrink-0 vh-100 sticky-top py-4 shadow-lg custom-sidebar" 
         style={{ 
           width: '260px', 
           backgroundColor: '#1e293b', 
           borderRight: '1px solid rgba(255,255,255,0.05)' 
         }}>
      
      {/* Brand Logo Section */}
      <div className="d-flex align-items-center mb-5 px-3 brand-logo"
           style={{ color: '#fdfdfd', cursor: 'pointer', transition: 'all 0.3s ease' }}>
        <div className="bg-indigo p-2 rounded-3 me-2" style={{ backgroundColor: '#818cf8' }}>
            <ShieldCheck size={20} color="white" strokeWidth={2.5} />
        </div>
        <span className="fw-bold fs-5 tracking-tight">HR Analytics</span>
      </div>

      <ul className="nav nav-pills flex-column mb-auto gap-1 px-2">
        <li>
          <NavLink to="/" style={({isActive}) => isActive ? activeStyle : {}} className={linkClass}>
            <LayoutDashboard size={18} />
            <span className="fw-medium small text-uppercase" style={{ letterSpacing: '0.5px' }}>
                {isAdmin ? 'Dashboard' : 'My Stats'}
            </span>
          </NavLink>
        </li>
        <li>
          <NavLink to="/apply-leave" style={({isActive}) => isActive ? activeStyle : {}} className={linkClass}>
            <CalendarPlus size={18} />
            <span className="fw-medium small text-uppercase" style={{ letterSpacing: '0.5px' }}>Apply Leave</span>
          </NavLink>
        </li>

        {isAdmin && <>
            <div className="small fw-bold mt-5 mb-2 px-3 text-white text-uppercase" style={{ fontSize: '0.65rem', letterSpacing: '1.5px' }}>
                Administration
            </div>
            <li>
                <NavLink to="/employees" style={({isActive}) => isActive ? activeStyle : {}} className={linkClass}>
                    <Users size={18} />
                    <span className="fw-medium small text-uppercase" style={{ letterSpacing: '0.5px' }}>Employees</span>
                </NavLink>
            </li>
            <li>
                <NavLink to="/leave-requests" style={({isActive}) => isActive ? activeStyle : {}} className={linkClass}>
                    <ClipboardCheck size={18} />
                    <span className="fw-medium small text-uppercase" style={{ letterSpacing: '0.5px' }}>Requests</span>
                </NavLink>
            </li>
        </>}
      </ul>

      {/* Profile Section */}
      <div className="mt-auto mx-3 p-3 rounded-4" style={{ backgroundColor: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.05)' }}>
        <div className="d-flex align-items-center justify-content-between">
          <div className="d-flex align-items-center gap-2">
            <div className="rounded-circle d-flex justify-content-center align-items-center text-white fw-bold shadow-sm" 
                 style={{ width: '38px', height: '38px', backgroundColor: '#818cf8', fontSize: '0.85rem' }}>
              {user.name.charAt(0)}
            </div>
            <div className="d-flex flex-column">
              <span className="text-white fw-bold small" style={{ fontSize: '0.8rem' }}>{user.name}</span>
              <span style={{ fontSize: '10px', color: '#94a3b8', textTransform: 'uppercase' }}>{user.role}</span>
            </div>
          </div>
          <button className="btn btn-sm p-1 text-white hover-text-white border-0" onClick={onLogout} title="Logout">
            <LogOut size={16} />
          </button>
        </div>
      </div>
    </div>
  );
};

export default Sidebar;