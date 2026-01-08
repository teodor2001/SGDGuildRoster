'use client';
import { useState, useEffect } from 'react';
import { db } from './firebase'; 
import { collection, getDocs } from 'firebase/firestore';
import Link from 'next/link';
import Image from 'next/image';
import { Shield, Users, Crown, Zap } from 'lucide-react';

export default function PublicRoster() {
  const [members, setMembers] = useState<any[]>([]);
  const [stats, setStats] = useState({ total: 0, officers: 0, topSchool: 'None' });

  useEffect(() => {
    const getMembers = async () => {
      const querySnapshot = await getDocs(collection(db, "members"));
      const data = querySnapshot.docs.map(doc => ({ ...doc.data(), id: doc.id }));
      setMembers(data);

      const schoolCounts: any = {};
      let officerCount = 0;
      data.forEach((m: any) => {
        if (m.rank === 'Officer' || m.rank === 'Leader') officerCount++;
        schoolCounts[m.school] = (schoolCounts[m.school] || 0) + 1;
      });
      
      const topSchool = Object.keys(schoolCounts).reduce((a, b) => schoolCounts[a] > schoolCounts[b] ? a : b, 'None');
      setStats({ total: data.length, officers: officerCount, topSchool });
    };
    getMembers();
  }, []);

  return (
    <div className="container py-5">
      {/* --- HERO SECTION (UPDATED) --- */}
      <div className="glass-card p-5 mb-5 text-center position-relative overflow-hidden">
        {/* Decorative background glow */}
        <div className="position-absolute top-0 start-50 translate-middle" 
             style={{ width: '400px', height: '400px', background: 'var(--btn-pink-bg)', filter: 'blur(120px)', opacity: 0.15, zIndex: 0 }}></div>
        
        <div className="position-relative" style={{ zIndex: 1 }}>
          <div className="mb-4">
             <Image src="/logo.png" alt="Guild Logo" width={200} height={200} className="object-fit-contain drop-shadow-lg" />
          </div>
          {/* NAME UPDATED: Removed "Shadow" */}
          <h1 className="display-4 fw-bold text-dynamic-header mb-2">Shimmering Gray Dragons</h1>
          <p className="lead text-dynamic-muted mb-4">The most prestigious guild in the Spiral. United by magic, bound by friendship.</p>
          
          <Link href="/login" className="btn btn-outline-secondary rounded-pill px-4 btn-sm d-inline-flex align-items-center">
            <Shield size={14} className="me-2" /> Officer Login
          </Link>
        </div>
      </div>
      <div className="row g-4 mb-5 justify-content-center">
        <div className="col-md-4">
          <div className="glass-card p-4 d-flex align-items-center gap-3 h-100">
            <div className="bg-primary bg-opacity-10 p-3 rounded-circle text-primary"><Users size={32}/></div>
            <div>
              <h3 className="fw-bold mb-0 text-dynamic-header">{stats.total}</h3>
              <small className="text-dynamic-muted text-uppercase fw-bold">Active Wizards</small>
            </div>
          </div>
        </div>
        <div className="col-md-4">
          <div className="glass-card p-4 d-flex align-items-center gap-3 h-100">
            <div className="bg-warning bg-opacity-10 p-3 rounded-circle text-warning"><Crown size={32}/></div>
            <div>
              <h3 className="fw-bold mb-0 text-dynamic-header">{stats.officers}</h3>
              <small className="text-dynamic-muted text-uppercase fw-bold">Council Members</small>
            </div>
          </div>
        </div>
        <div className="col-md-4">
          <div className="glass-card p-4 d-flex align-items-center gap-3 h-100">
            <div className="bg-danger bg-opacity-10 p-3 rounded-circle text-danger"><Zap size={32}/></div>
            <div>
              <h3 className="fw-bold mb-0 text-dynamic-header">{stats.topSchool}</h3>
              <small className="text-dynamic-muted text-uppercase fw-bold">Dominant School</small>
            </div>
          </div>
        </div>
      </div>

      {/* --- ROSTER TABLE --- */}
      <div className="glass-card p-4 border-0">
        <div className="d-flex justify-content-between align-items-center mb-4 ps-2">
          <h4 className="fw-bold mb-0 text-dynamic-header">Guild Members</h4>
          <span className="badge bg-secondary bg-opacity-25 text-dynamic-muted rounded-pill px-3">Season 2026</span>
        </div>
        <div className="table-responsive">
          <table className="table table-hover mb-0" style={{ color: 'var(--text-main)' }}>
            <thead>
              <tr style={{ color: 'var(--table-header-color)' }}>
                <th className="py-3 ps-4">Discord</th>
                <th className="py-3">Wizard Name</th>
                <th className="py-3">Level</th>
                <th className="py-3">School</th>
                <th className="py-3">Rank</th>
              </tr>
            </thead>
            <tbody>
              {members.length === 0 ? (
                 <tr><td colSpan={5} className="text-center py-5 text-dynamic-muted">Summoning guild members...</td></tr>
              ) : members.map((member) => (
                <tr key={member.id} style={{ borderBottom: '1px solid var(--glass-border)' }}>
                  <td className="ps-4 text-dynamic-header fw-bold">{member.discord_handle}</td>
                  <td className="fw-bold">{member.in_game_name}</td>
                  <td className="text-info">{member.level || '—'}</td>
                  <td className="text-dynamic-muted">{member.school}</td>
                  <td>
                    <span className={`badge rounded-pill px-3 py-2 ${
                      member.rank === 'Leader' ? 'bg-warning text-dark' : 
                      member.rank === 'Officer' ? 'bg-info text-dark' :
                      'bg-secondary text-white'
                    }`}>
                      {member.rank}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}