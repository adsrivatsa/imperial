package server

import (
	"encoding/json"
	"imperials/pgstore"
	"io"
	"net/http"

	jwt "github.com/golang-jwt/jwt/v5"
	"github.com/gorilla/mux"
	"github.com/mitchellh/mapstructure"
)

func (s *Server) handleAPIServers(w http.ResponseWriter, r *http.Request) {
	servers, err := pgstore.ListServers()
	if err != nil {
		WriteJson(w, http.StatusInternalServerError, map[string]string{"error": err.Error()})
		return
	}
	WriteJson(w, http.StatusOK, map[string]interface{}{"servers": servers})
}

func (s *Server) handleAPIGames(w http.ResponseWriter, r *http.Request) {
	stage := r.URL.Query().Get("stage")
	if stage == "" {
		stage = "all"
	}
	games, err := pgstore.ListGames(stage)
	if err != nil {
		WriteJson(w, http.StatusInternalServerError, map[string]string{"error": err.Error()})
		return
	}
	WriteJson(w, http.StatusOK, map[string]interface{}{"games": games})
}

func (s *Server) handleAPIGameByID(w http.ResponseWriter, r *http.Request) {
	gameID := mux.Vars(r)["id"]
	g, err := pgstore.GetGameDetail(gameID)
	if err != nil {
		WriteJson(w, http.StatusInternalServerError, map[string]string{"error": err.Error()})
		return
	}
	if g == nil {
		WriteJson(w, http.StatusNotFound, map[string]string{"error": "Game not found"})
		return
	}
	WriteJson(w, http.StatusOK, map[string]interface{}{"game": g})
}

func (s *Server) handleAPIMaps(w http.ResponseWriter, r *http.Request) {
	var email string
	if authHeader := r.Header.Get("Authorization"); authHeader != "" {
		if token, err := VerifyJWT(authHeader); err == nil && token.Valid {
			if claims, ok := token.Claims.(jwt.MapClaims); ok {
				if e, ok := claims["email"].(string); ok {
					email = e
				}
			}
		}
	}

	if r.Method == "GET" {
		uID, _ := pgstore.GetUserIDFromEmail(email)
		maps, err := pgstore.ListMapsForAPI(uID)
		if err != nil {
			WriteJson(w, http.StatusForbidden, map[string]string{"error": err.Error()})
			return
		}
		WriteJson(w, http.StatusOK, map[string]interface{}{"maps": maps})
		return
	}

	if r.Method == "POST" {
		var claims jwt.MapClaims
		mapstructure.Decode(r.Context().Value(ContextKey("claims")), &claims)
		claimEmail, _ := claims["email"].(string)
		if claimEmail == "" {
			WriteJson(w, http.StatusForbidden, map[string]string{"error": "Cannot do this unless logged in"})
			return
		}

		uID, err := pgstore.GetUserIDFromEmail(claimEmail)
		if err != nil || uID == "" {
			WriteJson(w, http.StatusForbidden, map[string]string{"error": "User not found"})
			return
		}

		body, err := io.ReadAll(r.Body)
		if err != nil {
			WriteJson(w, http.StatusBadRequest, map[string]string{"error": "Invalid request body"})
			return
		}

		var payload struct {
			Name string `json:"name"`
		}
		if err := json.Unmarshal(body, &payload); err != nil || payload.Name == "" {
			WriteJson(w, http.StatusBadRequest, map[string]string{"error": "Map name is required"})
			return
		}

		if err := pgstore.SetMap(payload.Name, uID, body); err != nil {
			WriteJson(w, http.StatusForbidden, map[string]string{"error": err.Error()})
			return
		}

		WriteJson(w, http.StatusOK, map[string]interface{}{})
		return
	}

	w.WriteHeader(http.StatusMethodNotAllowed)
}

func (s *Server) handleAPIMapByName(w http.ResponseWriter, r *http.Request) {
	name := mux.Vars(r)["name"]
	m, err := pgstore.GetMapRow(name)
	if err != nil {
		WriteJson(w, http.StatusForbidden, map[string]string{"error": err.Error()})
		return
	}
	WriteJson(w, http.StatusOK, map[string]interface{}{"map": m})
}

func (s *Server) handleAPIUserByID(w http.ResponseWriter, r *http.Request) {
	idOrUsername := mux.Vars(r)["id"]
	user, err := pgstore.GetUserProfile(idOrUsername)
	if err != nil {
		WriteJson(w, http.StatusInternalServerError, map[string]string{"error": err.Error()})
		return
	}
	if user == nil {
		WriteJson(w, http.StatusNotFound, map[string]string{"error": "User not found"})
		return
	}
	WriteJson(w, http.StatusOK, user)
}
