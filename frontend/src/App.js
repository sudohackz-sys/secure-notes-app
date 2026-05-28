import { useEffect, useState } from "react";
import "./App.css";

function App() {

    // ============================
    // AUTH STATES
    // ============================

    const [isLogin, setIsLogin] =
        useState(true);

    const [username, setUsername] =
        useState("");

    const [password, setPassword] =
        useState("");

    const [token, setToken] =
        useState(
            localStorage.getItem(
                "accessToken"
            ) || ""
        );


    // ============================
    // NOTES
    // ============================

    const [title, setTitle] =
        useState("");

    const [content, setContent] =
        useState("");

    const [notes, setNotes] =
        useState([]);

    const [editingId, setEditingId] =
        useState(null);


    // ============================
    // REGISTER
    // ============================

    async function register() {

        const response = await fetch(
            "http://localhost:3000/register",
            {
                method: "POST",

                headers: {
                    "Content-Type":
                        "application/json"
                },

                body: JSON.stringify({
                    username,
                    password
                })
            }
        );

        const data =
            await response.json();

        alert(data.message);
    }


    // ============================
    // LOGIN
    // ============================

    async function login() {

        const response = await fetch(
            "http://localhost:3000/login",
            {
                method: "POST",

                headers: {
                    "Content-Type":
                        "application/json"
                },

                body: JSON.stringify({
                    username,
                    password
                })
            }
        );

        const data =
            await response.json();

        if (data.accessToken) {

            localStorage.setItem(
                "accessToken",
                data.accessToken
            );

            localStorage.setItem(
                "refreshToken",
                data.refreshToken
            );

            localStorage.setItem(
                "username",
                username
            );

            setToken(
                data.accessToken
            );

        } else {

            alert(data.message);
        }
    }


    // ============================
    // REFRESH ACCESS TOKEN
    // ============================

    async function refreshAccessToken() {

        const refreshToken =
            localStorage.getItem(
                "refreshToken"
            );

        const response = await fetch(
            "http://localhost:3000/refresh-token",
            {
                method: "POST",

                headers: {
                    "Content-Type":
                        "application/json"
                },

                body: JSON.stringify({
                    refreshToken
                })
            }
        );

        const data =
            await response.json();

        if (data.accessToken) {

            localStorage.setItem(
                "accessToken",
                data.accessToken
            );

            setToken(
                data.accessToken
            );

            return data.accessToken;
        }

        logout();
    }


    // ============================
    // AUTH FETCH HELPER
    // ============================

    async function authFetch(
        url,
        options = {}
    ) {

        let accessToken =
            localStorage.getItem(
                "accessToken"
            );

        options.headers = {

            ...options.headers,

            Authorization:
                `Bearer ${accessToken}`
        };

        let response =
            await fetch(url, options);

        if (response.status === 401) {

            accessToken =
                await refreshAccessToken();

            options.headers.Authorization =
                `Bearer ${accessToken}`;

            response =
                await fetch(
                    url,
                    options
                );
        }

        return response;
    }


    // ============================
    // GET NOTES
    // ============================

    async function getNotes() {

        const response =
            await authFetch(
                "http://localhost:3000/my-notes"
            );

        const data =
            await response.json();

        setNotes(data);
    }


    // ============================
    // CREATE NOTE
    // ============================

    async function createNote() {

        if (
            !title.trim() ||
            !content.trim()
        ) {

            return alert(
                "Empty notes not allowed"
            );
        }

        const response =
            await authFetch(
                "http://localhost:3000/create-note",
                {
                    method: "POST",

                    headers: {
                        "Content-Type":
                            "application/json"
                    },

                    body: JSON.stringify({
                        title,
                        content
                    })
                }
            );

        const data =
            await response.json();

        alert(data.message);

        setTitle("");
        setContent("");

        getNotes();
    }


    // ============================
    // DELETE NOTE
    // ============================

    async function deleteNote(id) {

        const response =
            await authFetch(
                `http://localhost:3000/delete-note/${id}`,
                {
                    method: "DELETE"
                }
            );

        const data =
            await response.json();

        alert(data.message);

        getNotes();
    }


    // ============================
    // START EDIT
    // ============================

    function startEdit(note) {

        setEditingId(note._id);

        setTitle(note.title);

        setContent(note.content);
    }


    // ============================
    // UPDATE NOTE
    // ============================

    async function updateNote() {

        const response =
            await authFetch(
                `http://localhost:3000/edit-note/${editingId}`,
                {
                    method: "PUT",

                    headers: {
                        "Content-Type":
                            "application/json"
                    },

                    body: JSON.stringify({
                        title,
                        content
                    })
                }
            );

        const data =
            await response.json();

        alert(data.message);

        setEditingId(null);

        setTitle("");

        setContent("");

        getNotes();
    }


    // ============================
    // LOGOUT
    // ============================

    async function logout() {

        const refreshToken =
            localStorage.getItem(
                "refreshToken"
            );

        await fetch(
            "http://localhost:3000/logout",
            {
                method: "POST",

                headers: {
                    "Content-Type":
                        "application/json"
                },

                body: JSON.stringify({
                    refreshToken
                })
            }
        );

        localStorage.clear();

        setToken("");

        setNotes([]);
    }


    // ============================
    // AUTO LOAD NOTES
    // ============================

    useEffect(() => {

        if (token) {
            getNotes();
        }

    }, [token]);


    // ============================
    // UI
    // ============================

    return (

        <div className="main">

            <div className="glass">

                <div className="topbar">

                    <h1>
                        Secure Notes
                    </h1>

                    {token && (

                        <div className="profile">

                            👤 {

                                localStorage.getItem(
                                    "username"
                                )
                            }

                        </div>
                    )}

                </div>


                {!token ? (

                    <>

                        <input
                            type="text"
                            placeholder="Username"
                            value={username}
                            onChange={(e) =>
                                setUsername(
                                    e.target.value
                                )
                            }
                        />

                        <input
                            type="password"
                            placeholder="Password"
                            value={password}
                            onChange={(e) =>
                                setPassword(
                                    e.target.value
                                )
                            }
                        />

                        <button
                            onClick={
                                isLogin
                                ? login
                                : register
                            }
                        >

                            {isLogin
                                ? "Login"
                                : "Register"}

                        </button>


                        <p
                            className="switch"
                            onClick={() =>
                                setIsLogin(
                                    !isLogin
                                )
                            }
                        >

                            {isLogin
                                ? "Create account"
                                : "Already have account?"}

                        </p>

                    </>

                ) : (

                    <>

                        <button
                            className="logout"
                            onClick={logout}
                        >
                            Logout
                        </button>


                        <input
                            type="text"
                            placeholder="Note title"
                            value={title}
                            onChange={(e) =>
                                setTitle(
                                    e.target.value
                                )
                            }
                        />

                        <textarea
                            placeholder="Write secure note..."
                            value={content}
                            onChange={(e) =>
                                setContent(
                                    e.target.value
                                )
                            }
                        />


                        {editingId ? (

                            <button
                                onClick={updateNote}
                            >
                                Update Note
                            </button>

                        ) : (

                            <button
                                onClick={createNote}
                            >
                                Create Note
                            </button>
                        )}


                        <div className="notes">

                            {notes.map((note) => (

                                <div
                                    className="note"
                                    key={note._id}
                                >

                                    <h2>
                                        {note.title}
                                    </h2>

                                    <p>
                                        {note.content}
                                    </p>


                                    <div className="actions">

                                        <button
                                            className="edit"
                                            onClick={() =>
                                                startEdit(
                                                    note
                                                )
                                            }
                                        >
                                            Edit
                                        </button>


                                        <button
                                            className="delete"
                                            onClick={() =>
                                                deleteNote(
                                                    note._id
                                                )
                                            }
                                        >
                                            Delete
                                        </button>

                                    </div>

                                </div>
                            ))}

                        </div>

                    </>
                )}

            </div>

        </div>
    );
}

export default App;