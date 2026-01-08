'use client';
import { useState, useEffect, useRef } from 'react';
import { db, auth } from '../firebase';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import { useRouter } from 'next/navigation';
import { collection, getDocs, addDoc, deleteDoc, doc, writeBatch, getDoc, setDoc, updateDoc, arrayUnion, arrayRemove } from 'firebase/firestore';
import * as XLSX from 'xlsx';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { Download, Trash2, UserPlus, LogOut, Wand2, UploadCloud, FileSpreadsheet, Plus, Settings, X } from 'lucide-react';

export default function AdminDashboard() {
  const [user, setUser] = useState<any>(null);
  const [members, setMembers] = useState<any[]>([]);
  const [availableGuilds, setAvailableGuilds] = useState<string[]>(['Shimmering Gray Dragons', 'Deathly Squad', 'Stormy Squad']);
  const [newGuildName, setNewGuildName] = useState('');
  const [showGuildSettings, setShowGuildSettings] = useState(false);

  const [newMember, setNewMember] = useState({ 
    name: '', discord: '', school: 'Fire', rank: 'Member', level: '', guild: 'Shimmering Gray Dragons' 
  });
  const [loading, setLoading] = useState(true);
  const [importing, setImporting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const router = useRouter();

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      if (!currentUser) router.push('/login');
      else { 
        setUser(currentUser); 
        fetchMembers(); 
        fetchGuilds();
      }
    });
    return () => unsubscribe();
  }, [router]);

  const fetchMembers = async () => {
    const data = await getDocs(collection(db, "members"));
    setMembers(data.docs.map((doc) => ({ ...doc.data(), id: doc.id })));
    setLoading(false);
  };

  const fetchGuilds = async () => {
    const docRef = doc(db, "meta", "guilds");
    const docSnap = await getDoc(docRef);

    if (docSnap.exists()) {
      setAvailableGuilds(docSnap.data().names || []);
    } else {
      const defaults = ['Shimmering Gray Dragons', 'Deathly Squad', 'Stormy Squad'];
      await setDoc(docRef, { names: defaults });
      setAvailableGuilds(defaults);
    }
  };

  const handleAddGuild = async () => {
    if (!newGuildName.trim()) return;
    const docRef = doc(db, "meta", "guilds");
    await updateDoc(docRef, { names: arrayUnion(newGuildName) });
    setAvailableGuilds([...availableGuilds, newGuildName]);
    setNewGuildName('');
  };

  const handleDeleteGuild = async (guildName: string) => {
    if (!confirm(`Remove "${guildName}" from the list? (Existing members will keep this guild name)`)) return;
    const docRef = doc(db, "meta", "guilds");
    await updateDoc(docRef, { names: arrayRemove(guildName) });
    setAvailableGuilds(availableGuilds.filter(g => g !== guildName));
  };

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if(!newMember.name) return;
    const docRef = await addDoc(collection(db, "members"), {
      in_game_name: newMember.name, 
      discord_handle: newMember.discord,
      school: newMember.school, 
      rank: newMember.rank, 
      level: newMember.level, 
      guild: newMember.guild, 
      joined_at: new Date().toISOString()
    });
    setMembers([...members, { ...newMember, in_game_name: newMember.name, discord_handle: newMember.discord, id: docRef.id }]);
    setNewMember({ ...newMember, name: '', level: '' });
  };

  const handleDelete = async (id: string) => {
    if(!confirm("Are you sure you want to banish this wizard?")) return;
    await deleteDoc(doc(db, "members", id));
    setMembers(members.filter((m) => m.id !== id));
  };

  const handleImportClick = () => { fileInputRef.current?.click(); };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setImporting(true);
    const reader = new FileReader();
    
    reader.onload = async (event) => {
      try {
        const bstr = event.target?.result;
        const wb = XLSX.read(bstr, { type: 'binary' });
        const wsname = wb.SheetNames[0];
        const ws = wb.Sheets[wsname];
        const data = XLSX.utils.sheet_to_json(ws);

        const formattedData = data.map((row: any) => ({
          in_game_name: row['Name'] || row['name'] || row['Wizard'] || row['Wizard Name'] || 'Unknown',
          discord_handle: row['Discord'] || row['discord'] || row['User'] || '',
          school: row['School'] || row['school'] || 'Fire',
          rank: row['Rank'] || row['rank'] || 'Member',
          level: row['Level'] || row['level'] || '1',
          guild: row['Guild'] || 'Shimmering Gray Dragons',
          joined_at: new Date().toISOString()
        }));

        const batch = writeBatch(db);
        const newLocalMembers = [...members];

        for (const m of formattedData) {
          const docRef = doc(collection(db, "members"));
          batch.set(docRef, m);
          newLocalMembers.push({ ...m, id: docRef.id });
        }

        await batch.commit();
        setMembers(newLocalMembers);
        alert(`Successfully imported ${formattedData.length} wizards!`);
      } catch (err) {
        alert("Error reading file. Make sure it's a standard Excel (.xlsx) file.");
        console.error(err);
      }
      setImporting(false);
    };
    reader.readAsBinaryString(file);
    e.target.value = '';
  };

  const exportToExcel = () => {
    const ws = XLSX.utils.json_to_sheet(members.map(m => ({ 
      Name: m.in_game_name, Discord: m.discord_handle, Guild: m.guild, School: m.school, Rank: m.rank, Level: m.level 
    })));
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Guild Roster");
    XLSX.writeFile(wb, "Guild_Roster.xlsx");
  };

  const exportToPDF = () => {
    const doc = new jsPDF();
    doc.text("Wizard101 Guild Roster", 14, 10);
    const tableRows = members.map(m => [m.in_game_name, m.discord_handle, m.guild, m.level, m.school, m.rank]);
    autoTable(doc, { head: [["Name", "Discord", "Guild", "Level", "School", "Rank"]], body: tableRows });
    doc.save("Guild_Roster.pdf");
  };

  const handleLogout = async () => {
    await signOut(auth);
    router.push('/');
  };

  if (!user) return <div className="d-flex vh-100 justify-content-center align-items-center text-dynamic-header">Verifying Magic...</div>;

  return (
    <div className="container py-5">
      <input type="file" ref={fileInputRef} onChange={handleFileUpload} accept=".xlsx, .xls, .csv" style={{ display: 'none' }} />

      <div className="d-flex justify-content-between align-items-center mb-5 pb-3 border-bottom">
        <div>
          <h1 className="fw-bold mb-0 text-dynamic-header">Admin Dashboard</h1>
          <small className="text-dynamic-muted">Logged in as {user.email}</small>
        </div>
        <button onClick={handleLogout} className="btn btn-outline-danger d-flex align-items-center gap-2 rounded-pill px-4">
          <LogOut size={16} /> Logout
        </button>
      </div>

      <div className="row g-4 mb-5">
        <div className="col-lg-8">
          <div className="glass-card p-4 h-100">
            <h5 className="fw-bold mb-3 d-flex align-items-center gap-2 text-dynamic-header">
              <Wand2 size={20} /> Summon New Character
            </h5>
            <form onSubmit={handleAdd} className="row g-3 align-items-end">
              <div className="col-md-6">
                <label className="text-dynamic-muted small text-uppercase fw-bold ms-1">Discord</label>
                <input placeholder="@username" value={newMember.discord} onChange={e => setNewMember({...newMember, discord: e.target.value})} 
                  className="form-control form-control-dynamic rounded-3" />
              </div>
              <div className="col-md-6">
                <label className="text-dynamic-muted small text-uppercase fw-bold ms-1">Wizard Name</label>
                <input placeholder="Wolf Stormblade" value={newMember.name} onChange={e => setNewMember({...newMember, name: e.target.value})} 
                  className="form-control form-control-dynamic rounded-3" />
              </div>
              
              <div className="col-md-4">
                <label className="text-dynamic-muted small text-uppercase fw-bold ms-1">Guild</label>
                <div className="input-group">
                  <select value={newMember.guild} onChange={e => setNewMember({...newMember, guild: e.target.value})} 
                    className="form-select form-control-dynamic rounded-start-3">
                    {availableGuilds.map(g => <option key={g} value={g}>{g}</option>)}
                  </select>
                  <button type="button" className="btn btn-outline-secondary" onClick={() => setShowGuildSettings(!showGuildSettings)}>
                    <Settings size={16}/>
                  </button>
                </div>
              </div>
              <div className="col-md-2">
                <label className="text-dynamic-muted small text-uppercase fw-bold ms-1">Level</label>
                <input placeholder="170" type="number" value={newMember.level} onChange={e => setNewMember({...newMember, level: e.target.value})} 
                  className="form-control form-control-dynamic rounded-3" />
              </div>
              <div className="col-md-2">
                <label className="text-dynamic-muted small text-uppercase fw-bold ms-1">School</label>
                <select value={newMember.school} onChange={e => setNewMember({...newMember, school: e.target.value})} 
                  className="form-select form-control-dynamic rounded-3">
                  {['Fire', 'Ice', 'Storm', 'Myth', 'Life', 'Death', 'Balance'].map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              
              {/* RANK DROPDOWN RESTORED HERE */}
              <div className="col-md-2">
                <label className="text-dynamic-muted small text-uppercase fw-bold ms-1">Rank</label>
                <select value={newMember.rank} onChange={e => setNewMember({...newMember, rank: e.target.value})} 
                  className="form-select form-control-dynamic rounded-3">
                  <option value="Leader">Leader</option>
                  <option value="Guild Manager">Guild Manager</option>
                  <option value="Recruiter">Recruiter</option>
                  <option value="Member">Member</option>
                </select>
              </div>

              <div className="col-md-2">
                 <button type="submit" className="btn btn-dynamic-pink w-100 rounded-3 mt-4">
                  <UserPlus size={20}/>
                </button>
              </div>
            </form>
          </div>
        </div>

        <div className="col-lg-4">
           {showGuildSettings ? (
             <div className="glass-card p-4 h-100 border border-info border-opacity-25">
               <div className="d-flex justify-content-between mb-3">
                  <h6 className="fw-bold text-info mb-0 d-flex align-items-center gap-2"><Settings size={18}/> Manage Guilds</h6>
                  <button onClick={() => setShowGuildSettings(false)} className="btn btn-sm btn-link text-dynamic-muted p-0"><X size={18}/></button>
               </div>
               
               <div className="input-group mb-3">
                 <input 
                    placeholder="New Guild Name..." 
                    value={newGuildName}
                    onChange={(e) => setNewGuildName(e.target.value)}
                    className="form-control form-control-sm form-control-dynamic"
                 />
                 <button onClick={handleAddGuild} className="btn btn-sm btn-info text-white"><Plus size={16}/></button>
               </div>

               <div className="overflow-auto" style={{maxHeight: '150px'}}>
                 {availableGuilds.map(g => (
                   <div key={g} className="d-flex justify-content-between align-items-center p-2 mb-1 rounded bg-black bg-opacity-10">
                     <small className="text-dynamic-muted fw-bold">{g}</small>
                     <button onClick={() => handleDeleteGuild(g)} className="btn btn-link text-danger p-0"><Trash2 size={14}/></button>
                   </div>
                 ))}
               </div>
             </div>
           ) : (
             <div className="glass-card p-4 h-100 d-flex flex-column justify-content-center">
                <h5 className="fw-bold text-secondary mb-3 text-center">Roster Tools</h5>
                <div className="d-grid gap-2">
                  <button onClick={handleImportClick} className="btn btn-outline-secondary d-flex align-items-center justify-content-center gap-2 rounded-3 py-2">
                    <UploadCloud size={18}/> Import Excel
                  </button>
                  <div className="d-flex gap-2">
                    <button onClick={exportToExcel} className="btn btn-success flex-grow-1 d-flex align-items-center justify-content-center gap-2 rounded-3 py-2">
                      <FileSpreadsheet size={18}/> Excel
                    </button>
                    <button onClick={exportToPDF} className="btn btn-danger flex-grow-1 d-flex align-items-center justify-content-center gap-2 rounded-3 py-2">
                      <Download size={18}/> PDF
                    </button>
                  </div>
                </div>
             </div>
           )}
        </div>
      </div>

      <div className="glass-card p-4">
        <div className="table-responsive">
          <table className="table table-hover mb-0" style={{ color: 'var(--text-main)' }}>
            <thead>
              <tr style={{ color: 'var(--table-header-color)' }}>
                <th className="py-3 ps-4">Discord</th>
                <th className="py-3">Name</th>
                <th className="py-3">Guild</th>
                <th className="py-3">Level</th>
                <th className="py-3">School</th>
                <th className="py-3">Rank</th>
                <th className="py-3 text-end pe-4">Action</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={7} className="text-center py-5 text-dynamic-muted">Consulting the stars...</td></tr>
              ) : members.map((member) => (
                <tr key={member.id} style={{ borderBottom: '1px solid var(--glass-border)' }}>
                  <td className="ps-4 fw-bold text-dynamic-header">{member.discord_handle}</td>
                  <td className="fw-bold">{member.in_game_name}</td>
                  <td>
                     <span className={`badge rounded-pill border fw-normal ${
                      member.guild === 'Deathly Squad' ? 'bg-dark text-light border-secondary' : 
                      member.guild === 'Stormy Squad' ? 'bg-primary bg-opacity-25 text-primary border-primary' : 
                      'bg-light text-dark border-secondary'
                    }`}>
                      {member.guild || 'SGD'}
                    </span>
                  </td>
                  <td className="text-info">{member.level || '—'}</td>
                  <td className="text-dynamic-muted">{member.school}</td>
                  <td>
                    {/* NEW BADGE LOGIC */}
                    <span className={`badge rounded-pill px-3 ${
                      member.rank === 'Leader' ? 'bg-warning text-dark' : 
                      member.rank === 'Guild Manager' ? 'bg-info text-dark' :
                      member.rank === 'Recruiter' ? 'bg-primary text-white' :
                      'bg-secondary text-light'
                    }`}>
                      {member.rank}
                    </span>
                  </td>
                  <td className="text-end pe-4">
                    <button onClick={() => handleDelete(member.id)} className="btn btn-sm btn-outline-danger border-0 rounded-circle"><Trash2 size={18} /></button>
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