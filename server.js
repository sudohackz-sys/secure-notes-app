const express = require("express");
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const cors = require("cors");

const app = express();

app.use(express.json());
app.use(cors());


// ============================
// DATABASE CONNECTION
// ============================

mongoose.connect(
    "mongodb://localhost:27017/backenddb"
)
.then(() => {
    console.log("MongoDB connected");
})
.catch((err) => {
    console.log(err);
});


// ============================
// SECRET KEY
// ============================

const SECRET_KEY =
    "supersecretkey";


// ============================
// REFRESH TOKEN STORAGE
// ============================

let refreshTokens = [];


// ============================
// USER SCHEMA
// ============================

const userSchema =
    new mongoose.Schema({

        username: String,

        password: String
    });

const User =
    mongoose.model(
        "User",
        userSchema
    );


// ============================
// NOTE SCHEMA
// ============================

const noteSchema =
    new mongoose.Schema({

        title: String,

        content: String,

        userId: String
    });

const Note =
    mongoose.model(
        "Note",
        noteSchema
    );


// ============================
// AUTH MIDDLEWARE
// ============================

function auth(req, res, next) {

    const authHeader =
        req.headers.authorization;

    if (!authHeader) {

        return res.json({
            message:
                "Access token missing"
        });
    }

    const token =
        authHeader.split(" ")[1];

    try {

        const decoded =
            jwt.verify(
                token,
                SECRET_KEY
            );

        req.user = decoded;

        next();

    } catch {

        res.status(401).json({
            message:
                "Access token expired"
        });
    }
}


// ============================
// REGISTER
// ============================

app.post(
    "/register",
    async (req, res) => {

        const data = req.body;

        if (
            !data.username.trim() ||
            !data.password.trim()
        ) {

            return res.json({
                message:
                    "Fields cannot be empty"
            });
        }

        const existingUser =
            await User.findOne({
                username:
                    data.username
            });

        if (existingUser) {

            return res.json({
                message:
                    "Username already exists"
            });
        }

        const hashedPassword =
            await bcrypt.hash(
                data.password,
                10
            );

        const newUser =
            new User({

                username:
                    data.username,

                password:
                    hashedPassword
            });

        await newUser.save();

        res.json({
            message:
                "User registered"
        });
    }
);


// ============================
// LOGIN
// ============================

app.post(
    "/login",
    async (req, res) => {

        const data = req.body;

        const foundUser =
            await User.findOne({
                username:
                    data.username
            });

        if (!foundUser) {

            return res.json({
                message:
                    "User not found"
            });
        }

        const isPasswordCorrect =
            await bcrypt.compare(
                data.password,
                foundUser.password
            );

        if (!isPasswordCorrect) {

            return res.json({
                message:
                    "Wrong password"
            });
        }


        // ACCESS TOKEN

        const accessToken =
            jwt.sign(
                {
                    username:
                        foundUser.username
                },
                SECRET_KEY,
                {
                    expiresIn:
                        "15m"
                }
            );


        // REFRESH TOKEN

        const refreshToken =
            jwt.sign(
                {
                    username:
                        foundUser.username
                },
                SECRET_KEY,
                {
                    expiresIn:
                        "7d"
                }
            );


        refreshTokens.push(
            refreshToken
        );

        res.json({

            message:
                "Login successful",

            accessToken,

            refreshToken
        });
    }
);


// ============================
// REFRESH TOKEN
// ============================

app.post(
    "/refresh-token",
    (req, res) => {

        const refreshToken =
            req.body.refreshToken;

        if (
            !refreshToken ||
            !refreshTokens.includes(
                refreshToken
            )
        ) {

            return res.json({
                message:
                    "Invalid refresh token"
            });
        }

        try {

            const decoded =
                jwt.verify(
                    refreshToken,
                    SECRET_KEY
                );

            const newAccessToken =
                jwt.sign(
                    {
                        username:
                            decoded.username
                    },
                    SECRET_KEY,
                    {
                        expiresIn:
                            "15m"
                    }
                );

            res.json({
                accessToken:
                    newAccessToken
            });

        } catch {

            res.json({
                message:
                    "Refresh token expired"
            });
        }
    }
);


// ============================
// CREATE NOTE
// ============================

app.post(
    "/create-note",
    auth,
    async (req, res) => {

        const data = req.body;

        if (
            !data.title.trim() ||
            !data.content.trim()
        ) {

            return res.json({
                message:
                    "Empty notes not allowed"
            });
        }

        const newNote =
            new Note({

                title:
                    data.title,

                content:
                    data.content,

                userId:
                    req.user.username
            });

        await newNote.save();

        res.json({
            message:
                "Note created"
        });
    }
);


// ============================
// GET NOTES
// ============================

app.get(
    "/my-notes",
    auth,
    async (req, res) => {

        const notes =
            await Note.find({

                userId:
                    req.user.username
            });

        res.json(notes);
    }
);


// ============================
// DELETE NOTE
// ============================

app.delete(
    "/delete-note/:id",
    auth,
    async (req, res) => {

        await Note.findByIdAndDelete(
            req.params.id
        );

        res.json({
            message:
                "Note deleted"
        });
    }
);


// ============================
// EDIT NOTE
// ============================

app.put(
    "/edit-note/:id",
    auth,
    async (req, res) => {

        const data = req.body;

        if (
            !data.title.trim() ||
            !data.content.trim()
        ) {

            return res.json({
                message:
                    "Fields cannot be empty"
            });
        }

        await Note.findByIdAndUpdate(
            req.params.id,
            {
                title:
                    data.title,

                content:
                    data.content
            }
        );

        res.json({
            message:
                "Note updated"
        });
    }
);


// ============================
// LOGOUT
// ============================

app.post(
    "/logout",
    (req, res) => {

        const refreshToken =
            req.body.refreshToken;

        refreshTokens =
            refreshTokens.filter(
                (token) =>
                    token !== refreshToken
            );

        res.json({
            message:
                "Logged out"
        });
    }
);


// ============================
// HOME
// ============================

app.get("/", (req, res) => {

    res.send(
        "Backend running"
    );
});


// ============================
// START SERVER
// ============================

app.listen(3000, () => {

    console.log(
        "Server running on port 3000"
    );
});