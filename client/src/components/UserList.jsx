import { Search, LogOut } from "lucide-react";
export default function UserList({
  users,
  selectedUser,
  onSelect,
  search,
  setSearch,
  currentUser,
  chatMap,
  onLogout,
}) {
  const filtered = users.filter((user) =>
    (user?.username || "").toLowerCase().includes((search || "").toLowerCase()),
  );
  return (
    <aside className="sidebar">
      <div className="sidebar-top">
        <div className="brand">
          <span className="brand-mark">c</span>
          <span>Chatly</span>
        </div>
        <div className="profile">
          <div className="avatar self-avatar">
            {currentUser.username[0]?.toUpperCase()}
          </div>
          <span className="profile-name">{currentUser.username}</span>
          <button
            className="logout-button"
            onClick={onLogout}
            title="Log out"
            aria-label="Log out"
          >
            <LogOut size={18} />
          </button>
        </div>
      </div>
      <div className="search-box">
        <Search size={17} />
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search or start a new chat"
        />
      </div>
      <div className="list-heading">
        MESSAGES <span>{filtered.length}</span>
      </div>
      <div className="users-scroll">
        {filtered.map((user) => {
          const chat = chatMap.get(user._id);
          const last = chat?.lastMessage;
          return (
            <button
              className={`user-item ${selectedUser?._id === user._id ? "active" : ""}`}
              key={user._id}
              onClick={() => onSelect(user)}
            >
              <div className="avatar">
                {user.username?.[0]?.toUpperCase() || "?"}
              </div>

              <div className="user-info">
                <div className="user-line">
                  <strong>{user.username || "Unknown User"}</strong>
                  <time>
                    {last
                      ? new Date(last.createdAt).toLocaleTimeString([], {
                          hour: "numeric",
                          minute: "2-digit",
                        })
                      : ""}
                  </time>
                </div>
                <div className="preview">
                  {last
                    ? `${last.sender === currentUser._id ? "You: " : ""}${last.message}`
                    : "Start a conversation"}
                </div>
              </div>
            </button>
          );
        })}
        {filtered.length === 0 && (
          <p className="empty-search">No users found</p>
        )}
      </div>
    </aside>
  );
}
