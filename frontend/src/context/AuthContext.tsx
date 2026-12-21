
import {
    createContext,
    useContext,
    useEffect,
    useState,
    type ReactNode,
} from 'react'

import api from '../services/api'
import {
    loginUser,
    type LoginRequest,
} from '../services/authService'

export interface User {
    employee_id: number
    employee_code: string
    full_name: string
    email: string
    role: string
    designation: string | null
}

interface AuthContextType {
    user: User | null
    token: string | null
    isAuthenticated: boolean
    isLoading: boolean
    login: (credentials: LoginRequest) => Promise<User>
    logout: () => void
}

const AuthContext = createContext<AuthContextType | undefined>(
    undefined
)

interface AuthProviderProps {
    children: ReactNode
}

export function AuthProvider({ children }: AuthProviderProps) {
    const [token, setToken] = useState<string | null>(
        localStorage.getItem('access_token')
    )

    const [user, setUser] = useState<User | null>(null)
    const [isLoading, setIsLoading] = useState(true)

    // Restore the login session after refreshing the browser.
    useEffect(() => {
        const restoreSession = async () => {
            const savedToken = localStorage.getItem('access_token')

            if (!savedToken) {
                setIsLoading(false)
                return
            }

            try {
                const response = await api.get<User>('/auth/me')

                setUser(response.data)
                setToken(savedToken)
            } catch {
                localStorage.removeItem('access_token')
                setToken(null)
                setUser(null)
            } finally {
                setIsLoading(false)
            }
        }

        void restoreSession()
    }, [])

    // Login employee, manager or HR.
    const login = async (
        credentials: LoginRequest
    ): Promise<User> => {
        const response = await loginUser(credentials)

        localStorage.setItem('access_token', response.access_token)
        setToken(response.access_token)

        try {
            const profileResponse = await api.get<User>('/auth/me')

            setUser(profileResponse.data)

            return profileResponse.data
        } catch (error) {
            localStorage.removeItem('access_token')
            setToken(null)
            setUser(null)
            throw error
        }
    }

    // Logout user.
    const logout = () => {
        localStorage.removeItem('access_token')
        setToken(null)
        setUser(null)
    }

    return (
        <AuthContext.Provider
            value={{
                user,
                token,
                isAuthenticated: !!token && !!user,
                isLoading,
                login,
                logout,
            }}
        >
            {children}
        </AuthContext.Provider>
    )
}

// Access authentication details from other components.
export function useAuth() {
    const context = useContext(AuthContext)

    if (!context) {
        throw new Error('useAuth must be used inside AuthProvider')
    }

    return context
}
