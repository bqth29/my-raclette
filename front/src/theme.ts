import { createTheme } from '@mui/material/styles';

const display = '"Bricolage Grotesque", "Helvetica Neue", Arial, sans-serif';
const body = '"Figtree", "Helvetica Neue", Arial, sans-serif';

export const theme = createTheme({
  palette: {
    primary: { main: '#23483F', contrastText: '#FFFFFF' }, // vert sapin
    secondary: { main: '#F2B52E', contrastText: '#2A2108' }, // fromage fondu
    background: { default: '#F1F4EF', paper: '#FFFFFF' },
    text: { primary: '#1C2724', secondary: '#4F5F59' },
    divider: '#D8DFD9',
  },
  shape: { borderRadius: 10 },
  typography: {
    fontFamily: body,
    h1: { fontFamily: display, fontWeight: 700, fontSize: 'clamp(2rem, 5vw, 3rem)', lineHeight: 1.1, letterSpacing: '-0.02em' },
    h2: { fontFamily: display, fontWeight: 600, fontSize: '1.5rem', letterSpacing: '-0.01em' },
    h3: { fontFamily: display, fontWeight: 600, fontSize: '1.15rem' },
    button: { textTransform: 'none', fontWeight: 600 },
  },
  components: {
    MuiButton: { defaultProps: { disableElevation: true }, styleOverrides: { root: { paddingInline: 18 } } },
    MuiPaper: { defaultProps: { elevation: 0 }, styleOverrides: { root: { border: '1px solid #D8DFD9' } } },
    MuiTableCell: { styleOverrides: { head: { fontWeight: 600, color: '#4F5F59' } } },
  },
});
