# Ruleta de Rifa

App web simple para rifas con ruleta animada y panel de administrador.

## Uso

Abre `index.html` en tu navegador o usa un servidor local:

```bash
cd "/Users/enriquecristerna/proyecto ruleta"
python3 -m http.server 8000
```

- Ruleta: http://localhost:8000
- Administrador: http://localhost:8000/admin.html

## Panel de administrador

En **admin.html** puedes:

1. Subir un archivo **Excel (.xlsx, .xls)** o **CSV** con participantes
2. Descargar una **plantilla** con el formato correcto
3. Ver, buscar y eliminar participantes
4. Vaciar todos los datos cargados

### Columnas del Excel

| Folio | Nombre | Apellido | Contacto |
|-------|--------|----------|----------|
| 001   | María  | García   | maria@email.com |
| 002   | Carlos | López    | 555-123-4567 |

- **Folio**: número de 1 a 3 dígitos (se guarda como 000, 001, etc.)
- **Contacto**: teléfono, correo, WhatsApp o cualquier dato de contacto

Los datos se guardan en el navegador (`localStorage`).

### Archivo de prueba

Usa `ejemplo_sandbox.csv` para probar la carga (folios 100–110).

## Ruleta

La ruleta usa únicamente los **folios activos** configurados en el administrador. En la pantalla principal solo se muestran (sin editar).

En el administrador, sección **Folios activos en la ruleta**:

- Presets **Rifa (000–099)** y **Sandbox (100–200)**
- Agregar o quitar folios manualmente
- Sincronizar folios desde participantes cargados
- Al ganar un folio con datos cargados, se muestra nombre y contacto
# ruletabts
