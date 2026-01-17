import React, { useState, useEffect } from 'react';
import { Users, Trophy, AlertCircle, CheckCircle } from 'lucide-react';

// Simple storage implementation using localStorage
const storage = {
  get: (key) => {
    const data = localStorage.getItem(key);
    return data ? { value: data } : null;
  },
  set: (key, value) => {
    localStorage.setItem(key, value);
    return { value };
  }
};

const App = () => {
  const [currentView, setCurrentView] = useState('home');
  const [groupData, setGroupData] = useState(null);
  const [memberName, setMemberName] = useState('');
  const [loading, setLoading] = useState(true);
  const [tempGroupName, setTempGroupName] = useState('');
  const [tempMemberName, setTempMemberName] = useState('');

  const [healthGoal, setHealthGoal] = useState('');
  const [skillGoal, setSkillGoal] = useState('');
  const [togetherGoal, setTogetherGoal] = useState('');
  const [reward, setReward] = useState('');
  const [penalty, setPenalty] = useState('');

  const [checkInText, setCheckInText] = useState('');
  const [checkInImage, setCheckInImage] = useState(null);

  useEffect(() => {
    loadGroupData();
  }, []);

  const loadGroupData = () => {
    try {
      const result = storage.get('the7-group');
      if (result) {
        setGroupData(JSON.parse(result.value));
      }
      
      const savedMemberName = storage.get('the7-member-name');
      if (savedMemberName) {
        setMemberName(savedMemberName.value);
      }
      
      setLoading(false);
    } catch (error) {
      console.log('No existing group found');
      setLoading(false);
    }
  };

  const createGroup = () => {
    if (!tempGroupName || !tempMemberName) {
      alert('Please enter both group name and your name');
      return;
    }

    const newGroup = {
      name: tempGroupName,
      members: [{ name: tempMemberName, id: Date.now().toString() }],
      currentWeek: null,
      weekHistory: []
    };

    storage.set('the7-group', JSON.stringify(newGroup));
    storage.set('the7-member-name', tempMemberName);
    setGroupData(newGroup);
    setMemberName(tempMemberName);
    setCurrentView('dashboard');
  };

  const joinGroup = () => {
    if (!tempMemberName) {
      alert('Please enter your name');
      return;
    }

    if (groupData.members.length >= 7) {
      alert('Group is full! Maximum 7 members allowed.');
      return;
    }

    const updatedGroup = {
      ...groupData,
      members: [...groupData.members, { name: tempMemberName, id: Date.now().toString() }]
    };

    storage.set('the7-group', JSON.stringify(updatedGroup));
    storage.set('the7-member-name', tempMemberName);
    setGroupData(updatedGroup);
    setMemberName(tempMemberName);
    setCurrentView('dashboard');
  };

  const submitGoals = () => {
    if (!healthGoal || !skillGoal || !togetherGoal || !reward || !penalty) {
      alert('Please fill in all fields');
      return;
    }

    const currentMember = groupData.members.find(m => m.name === memberName);
    const weekStart = getWeekStart();

    const goalSubmission = {
      memberId: currentMember.id,
      memberName: memberName,
      health: healthGoal,
      skill: skillGoal,
      together: togetherGoal,
      reward: reward,
      penalty: penalty,
      submittedAt: new Date().toISOString()
    };

    let updatedWeek = groupData.currentWeek;
    if (!updatedWeek || updatedWeek.weekStart !== weekStart) {
      updatedWeek = {
        weekStart: weekStart,
        goalSubmissions: [],
        finalGoals: null,
        dailyCheckIns: {}
      };
    }

    const existingSubmissionIndex = updatedWeek.goalSubmissions.findIndex(
      s => s.memberId === currentMember.id
    );

    if (existingSubmissionIndex >= 0) {
      updatedWeek.goalSubmissions[existingSubmissionIndex] = goalSubmission;
    } else {
      updatedWeek.goalSubmissions.push(goalSubmission);
    }

    if (updatedWeek.goalSubmissions.length === groupData.members.length) {
      updatedWeek.finalGoals = {
        health: healthGoal,
        skill: skillGoal,
        together: togetherGoal,
        reward: reward,
        penalty: penalty,
        locked: true
      };
    }

    const updatedGroup = { ...groupData, currentWeek: updatedWeek };
    storage.set('the7-group', JSON.stringify(updatedGroup));
    setGroupData(updatedGroup);
    setCurrentView('dashboard');
  };

  const submitDailyCheckIn = (category) => {
    if (!checkInText) {
      alert('Please add a description of what you did');
      return;
    }

    const currentMember = groupData.members.find(m => m.name === memberName);
    const today = new Date().toISOString().split('T')[0];

    const checkIn = {
      memberId: currentMember.id,
      memberName: memberName,
      category: category,
      text: checkInText,
      image: checkInImage,
      date: today,
      timestamp: new Date().toISOString()
    };

    const updatedWeek = { ...groupData.currentWeek };
    if (!updatedWeek.dailyCheckIns[today]) {
      updatedWeek.dailyCheckIns[today] = [];
    }

    updatedWeek.dailyCheckIns[today] = updatedWeek.dailyCheckIns[today].filter(
      c => !(c.memberId === currentMember.id && c.category === category)
    );
    
    updatedWeek.dailyCheckIns[today].push(checkIn);

    const updatedGroup = { ...groupData, currentWeek: updatedWeek };
    storage.set('the7-group', JSON.stringify(updatedGroup));
    setGroupData(updatedGroup);
    
    setCheckInText('');
    setCheckInImage(null);
    setCurrentView('dashboard');
  };

  const handleImageUpload = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setCheckInImage(reader.result);
      };
      reader.readAsDataURL(file);
    }
  };

  const getWeekStart = () => {
    const now = new Date();
    const dayOfWeek = now.getDay();
    const diff = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
    const monday = new Date(now);
    monday.setDate(now.getDate() + diff);
    return monday.toISOString().split('T')[0];
  };

  const getCurrentDay = () => {
    return new Date().getDay();
  };

  const getTodayCheckIns = (category) => {
    if (!groupData.currentWeek || !groupData.currentWeek.dailyCheckIns) return [];
    const today = new Date().toISOString().split('T')[0];
    const todayCheckIns = groupData.currentWeek.dailyCheckIns[today] || [];
    return todayCheckIns.filter(c => c.category === category);
  };

  const hasSubmittedToday = (category) => {
    const currentMember = groupData.members.find(m => m.name === memberName);
    const todayCheckIns = getTodayCheckIns(category);
    return todayCheckIns.some(c => c.memberId === currentMember.id);
  };

  if (loading) {
    return <div className="flex items-center justify-center h-screen">Loading...</div>;
  }

  if (!groupData || currentView === 'home') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-purple-600 to-blue-600 flex items-center justify-center p-4">
        <div className="bg-white rounded-lg shadow-2xl p-8 max-w-md w-full">
          <div className="text-center mb-8">
            <h1 className="text-4xl font-bold text-purple-600 mb-2">The 7</h1>
            <p className="text-gray-600">Weekly group accountability for life goals</p>
          </div>

          {!groupData ? (
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Group Name</label>
                <input
                  type="text"
                  value={tempGroupName}
                  onChange={(e) => setTempGroupName(e.target.value)}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                  placeholder="Enter group name"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Your Name</label>
                <input
                  type="text"
                  value={tempMemberName}
                  onChange={(e) => setTempMemberName(e.target.value)}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                  placeholder="Enter your name"
                />
              </div>
              <button
                onClick={createGroup}
                className="w-full bg-purple-600 text-white py-3 rounded-lg font-semibold hover:bg-purple-700 transition"
              >
                Create Group
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="bg-purple-50 p-4 rounded-lg">
                <h3 className="font-semibold text-purple-900 mb-2">Join: {groupData.name}</h3>
                <p className="text-sm text-purple-700">
                  {groupData.members.length} / 7 members
                </p>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Your Name</label>
                <input
                  type="text"
                  value={tempMemberName}
                  onChange={(e) => setTempMemberName(e.target.value)}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                  placeholder="Enter your name"
                />
              </div>
              <button
                onClick={joinGroup}
                className="w-full bg-purple-600 text-white py-3 rounded-lg font-semibold hover:bg-purple-700 transition"
              >
                Join Group
              </button>
            </div>
          )}
        </div>
      </div>
    );
  }

  if (currentView === 'setGoals') {
    return (
      <div className="min-h-screen bg-gray-50 p-4">
        <div className="max-w-2xl mx-auto">
          <div className="bg-white rounded-lg shadow-lg p-6 mb-4">
            <h2 className="text-2xl font-bold text-purple-600 mb-4">Set Weekly Goals</h2>
            <p className="text-gray-600 mb-6">Propose goals for the group. Once all members submit, goals will be locked.</p>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Health Goal</label>
                <input
                  type="text"
                  value={healthGoal}
                  onChange={(e) => setHealthGoal(e.target.value)}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500"
                  placeholder="e.g., Run 5km daily"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">New Skill Goal</label>
                <input
                  type="text"
                  value={skillGoal}
                  onChange={(e) => setSkillGoal(e.target.value)}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500"
                  placeholder="e.g., Practice guitar 30 mins daily"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Read/Write/Do Together</label>
                <input
                  type="text"
                  value={togetherGoal}
                  onChange={(e) => setTogetherGoal(e.target.value)}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500"
                  placeholder="e.g., Read Atomic Habits chapter 1-3"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-green-700 mb-2">Group Reward</label>
                <input
                  type="text"
                  value={reward}
                  onChange={(e) => setReward(e.target.value)}
                  className="w-full px-4 py-2 border border-green-300 rounded-lg focus:ring-2 focus:ring-green-500"
                  placeholder="e.g., Group dinner at favorite restaurant"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-red-700 mb-2">Group Penalty</label>
                <input
                  type="text"
                  value={penalty}
                  onChange={(e) => setPenalty(e.target.value)}
                  className="w-full px-4 py-2 border border-red-300 rounded-lg focus:ring-2 focus:ring-red-500"
                  placeholder="e.g., $20 donation to charity from each person"
                />
              </div>

              <div className="flex gap-2">
                <button
                  onClick={() => setCurrentView('dashboard')}
                  className="flex-1 bg-gray-200 text-gray-700 py-3 rounded-lg font-semibold hover:bg-gray-300 transition"
                >
                  Cancel
                </button>
                <button
                  onClick={submitGoals}
                  className="flex-1 bg-purple-600 text-white py-3 rounded-lg font-semibold hover:bg-purple-700 transition"
                >
                  Submit Goals
                </button>
              </div>
            </div>
          </div>

          {groupData.currentWeek && groupData.currentWeek.goalSubmissions.length > 0 && (
            <div className="bg-white rounded-lg shadow-lg p-6">
              <h3 className="font-semibold text-gray-900 mb-4">
                Goal Submissions ({groupData.currentWeek.goalSubmissions.length}/{groupData.members.length})
              </h3>
              <div className="space-y-2">
                {groupData.currentWeek.goalSubmissions.map((sub, idx) => (
                  <div key={idx} className="flex items-center gap-2 text-sm text-gray-600">
                    <CheckCircle className="w-4 h-4 text-green-500" />
                    <span>{sub.memberName} submitted</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  if (currentView.startsWith('checkIn-')) {
    const category = currentView.split('-')[1];
    const categoryNames = {
      health: 'Health',
      skill: 'New Skill',
      together: 'Together'
    };

    return (
      <div className="min-h-screen bg-gray-50 p-4">
        <div className="max-w-2xl mx-auto">
          <div className="bg-white rounded-lg shadow-lg p-6 mb-4">
            <h2 className="text-2xl font-bold text-purple-600 mb-2">{categoryNames[category]}</h2>
            <p className="text-gray-600 mb-6">
              Goal: {groupData.currentWeek.finalGoals[category]}
            </p>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">What did you do?</label>
                <textarea
                  value={checkInText}
                  onChange={(e) => setCheckInText(e.target.value)}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500"
                  rows="4"
                  placeholder="Describe your progress today..."
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Upload Photo (Optional)</label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleImageUpload}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg"
                />
                {checkInImage && (
                  <img src={checkInImage} alt="Preview" className="mt-2 max-w-full h-48 object-cover rounded" />
                )}
              </div>

              <div className="flex gap-2">
                <button
                  onClick={() => setCurrentView('dashboard')}
                  className="flex-1 bg-gray-200 text-gray-700 py-3 rounded-lg font-semibold hover:bg-gray-300 transition"
                >
                  Cancel
                </button>
                <button
                  onClick={() => submitDailyCheckIn(category)}
                  className="flex-1 bg-purple-600 text-white py-3 rounded-lg font-semibold hover:bg-purple-700 transition"
                >
                  Submit Check-in
                </button>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-lg p-6">
            <h3 className="font-semibold text-gray-900 mb-4">Today's Check-ins</h3>
            <div className="space-y-4">
              {getTodayCheckIns(category).map((checkIn, idx) => (
                <div key={idx} className="border-l-4 border-purple-500 pl-4 py-2">
                  <div className="font-semibold text-sm text-gray-900">{checkIn.memberName}</div>
                  <p className="text-sm text-gray-600 mt-1">{checkIn.text}</p>
                  {checkIn.image && (
                    <img src={checkIn.image} alt="Check-in" className="mt-2 max-w-full h-32 object-cover rounded" />
                  )}
                  <p className="text-xs text-gray-400 mt-1">
                    {new Date(checkIn.timestamp).toLocaleTimeString()}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  const currentDay = getCurrentDay();
  const hasCurrentWeekGoals = groupData.currentWeek && groupData.currentWeek.finalGoals;

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="bg-purple-600 text-white p-6">
        <div className="max-w-4xl mx-auto">
          <h1 className="text-3xl font-bold mb-2">{groupData.name}</h1>
          <div className="flex items-center gap-2 text-purple-100">
            <Users className="w-4 h-4" />
            <span>{groupData.members.map(m => m.name).join(', ')}</span>
          </div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto p-4 space-y-4">
        {currentDay === 0 && (!hasCurrentWeekGoals || groupData.currentWeek.goalSubmissions.length < groupData.members.length) && (
          <div className="bg-yellow-50 border-l-4 border-yellow-400 p-4">
            <div className="flex items-start gap-2">
              <AlertCircle className="w-5 h-5 text-yellow-600 mt-0.5" />
              <div>
                <h3 className="font-semibold text-yellow-900">It's Sunday - Time to Set Goals!</h3>
                <p className="text-sm text-yellow-700 mt-1">
                  All members need to submit their goal proposals for this week.
                </p>
                <button
                  onClick={() => setCurrentView('setGoals')}
                  className="mt-2 bg-yellow-600 text-white px-4 py-2 rounded-lg text-sm font-semibold hover:bg-yellow-700 transition"
                >
                  Set Goals
                </button>
              </div>
            </div>
          </div>
        )}

        {hasCurrentWeekGoals && (
          <>
            <div className="bg-white rounded-lg shadow p-6">
              <h2 className="text-xl font-bold text-gray-900 mb-4">This Week's Goals</h2>
              
              <div className="space-y-3">
                <div className="flex items-start gap-3">
                  <span className="text-2xl">🏃</span>
                  <div className="flex-1">
                    <div className="font-semibold text-gray-900">Health</div>
                    <div className="text-gray-600">{groupData.currentWeek.finalGoals.health}</div>
                  </div>
                  {currentDay >= 1 && currentDay <= 6 && (
                    <button
                      onClick={() => setCurrentView('checkIn-health')}
                      disabled={hasSubmittedToday('health')}
                      className={`px-4 py-2 rounded-lg text-sm font-semibold transition ${
                        hasSubmittedToday('health')
                          ? 'bg-green-100 text-green-700'
                          : 'bg-purple-600 text-white hover:bg-purple-700'
                      }`}
                    >
                      {hasSubmittedToday('health') ? 'Done' : 'Check In'}
                    </button>
                  )}
                </div>

                <div className="flex items-start gap-3">
                  <span className="text-2xl">📚</span>
                  <div className="flex-1">
                    <div className="font-semibold text-gray-900">New Skill</div>
                    <div className="text-gray-600">{groupData.currentWeek.finalGoals.skill}</div>
                  </div>
                  {currentDay >= 1 && currentDay <= 6 && (
                    <button
                      onClick={() => setCurrentView('checkIn-skill')}
                      disabled={hasSubmittedToday('skill')}
                      className={`px-4 py-2 rounded-lg text-sm font-semibold transition ${
                        hasSubmittedToday('skill')
                          ? 'bg-green-100 text-green-700'
                          : 'bg-purple-600 text-white hover:bg-purple-700'
                      }`}
                    >
                      {hasSubmittedToday('skill') ? 'Done' : 'Check In'}
                    </button>
                  )}
                </div>

                <div className="flex items-start gap-3">
                  <span className="text-2xl">🤝</span>
                  <div className="flex-1">
                    <div className="font-semibold text-gray-900">Together</div>
                    <div className="text-gray-600">{groupData.currentWeek.finalGoals.together}</div>
                  </div>
                  {currentDay >= 1 && currentDay <= 6 && (
                    <button
                      onClick={() => setCurrentView('checkIn-together')}
                      disabled={hasSubmittedToday('together')}
                      className={`px-4 py-2 rounded-lg text-sm font-semibold transition ${
                        hasSubmittedToday('together')
                          ? 'bg-green-100 text-green-700'
                          : 'bg-purple-600 text-white hover:bg-purple-700'
                      }`}
                    >
                      {hasSubmittedToday('together') ? 'Done' : 'Check In'}
                    </button>
                  )}
                </div>
              </div>

              <div className="mt-6 pt-6 border-t border-gray-200 grid grid-cols-2 gap-4">
                <div className="bg-green-50 p-4 rounded-lg">
                  <div className="flex items-center gap-2 text-green-700 font-semibold mb-2">
                    <Trophy className="w-4 h-4" />
                    <span>Reward</span>
                  </div>
                  <p className="text-sm text-green-900">{groupData.currentWeek.finalGoals.reward}</p>
                </div>
                <div className="bg-red-50 p-4 rounded-lg">
                  <div className="flex items-center gap-2 text-red-700 font-semibold mb-2">
                    <AlertCircle className="w-4 h-4" />
                    <span>Penalty</span>
                  </div>
                  <p className="text-sm text-red-900">{groupData.currentWeek.finalGoals.penalty}</p>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-lg shadow p-6">
              <h2 className="text-xl font-bold text-gray-900 mb-4">Week Progress</h2>
              <div className="grid grid-cols-7 gap-2">
                {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((day, idx) => {
                  if (idx === 6) {
                    return (
                      <div key={day} className="text-center">
                        <div className="text-xs font-semibold text-gray-500 mb-2">{day}</div>
                        <div className="bg-purple-100 rounded-lg p-2 text-xs text-purple-700">Goals</div>
                      </div>
                    );
                  }

                  const weekStart = new Date(groupData.currentWeek.weekStart);
                  const checkDate = new Date(weekStart);
                  checkDate.setDate(weekStart.getDate() + idx + 1);
                  const dateStr = checkDate.toISOString().split('T')[0];
                  const checkIns = groupData.currentWeek.dailyCheckIns[dateStr] || [];
                  
                  const healthComplete = groupData.members.every(m =>
                    checkIns.some(c => c.memberId === m.id && c.category === 'health')
                  );
                  const skillComplete = groupData.members.every(m =>
                    checkIns.some(c => c.memberId === m.id && c.category === 'skill')
                  );
                  const togetherComplete = groupData.members.every(m =>
                    checkIns.some(c => c.memberId === m.id && c.category === 'together')
                  );

                  const allComplete = healthComplete && skillComplete && togetherComplete;
                  const isPast = checkDate < new Date();

                  return (
                    <div key={day} className="text-center">
                      <div className="text-xs font-semibold text-gray-500 mb-2">{day}</div>
                      <div className={`rounded-lg p-2 text-xs ${
                        allComplete ? 'bg-green-100 text-green-700' :
                        isPast ? 'bg-red-100 text-red-700' :
                        'bg-gray-100 text-gray-500'
                      }`}>
                        {allComplete ? 'Done' : isPast ? 'Miss' : 'Pending'}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </>
        )}

        {!hasCurrentWeekGoals && currentDay !== 0 && (
          <div className="bg-blue-50 border-l-4 border-blue-400 p-4">
            <div className="flex items-start gap-2">
              <AlertCircle className="w-5 h-5 text-blue-600 mt-0.5" />
              <div>
                <h3 className="font-semibold text-blue-900">No Active Week</h3>
                <p className="text-sm text-blue-700 mt-1">
                  Wait until Sunday to set goals for the upcoming week.
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default App;