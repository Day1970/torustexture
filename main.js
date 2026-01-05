var app = (function() {

    var gl;
    var prog;
    var model;
    var camera = {
        eye: [0, 1, 4],
        center: [0, 0, 0],
        up: [0, 1, 0],
        fovy: 60.0 * Math.PI / 180
    };
    var useProceduralTexture = false;
    

    function start() {
        init();
    }

    function init() {
        initWebGL();
        initShaderProgram();
        initUniforms();
        initModel();
        initEventHandler();
    }

    function initWebGL() {
        var canvas = document.getElementById('canvas');
        gl = canvas.getContext('experimental-webgl');
        gl.viewportWidth = canvas.width;
        gl.viewportHeight = canvas.height;
        gl.enable(gl.DEPTH_TEST);
        gl.clearColor(0.13, 0.22, 0.32, 1.0);
    }

    function initShaderProgram() {
        var vs = initShader(gl.VERTEX_SHADER, "vertexshader");
        var fs = initShader(gl.FRAGMENT_SHADER, "fragmentshader");
        prog = gl.createProgram();
        gl.attachShader(prog, vs);
        gl.attachShader(prog, fs);
        gl.bindAttribLocation(prog, 0, "aPosition");
        gl.linkProgram(prog);
        gl.useProgram(prog);
        prog.aTexCoord = gl.getAttribLocation(prog, "aTexCoord");
    }

    function initShader(shaderType, SourceTagId) {
        var shader = gl.createShader(shaderType);
        var shaderSource = document.getElementById(SourceTagId).text;
        gl.shaderSource(shader, shaderSource);
        gl.compileShader(shader);
        if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
            console.log(SourceTagId + ": " + gl.getShaderInfoLog(shader));
            return null;
        }
        return shader;
    }

    function initUniforms() {
        prog.uMVP = gl.getUniformLocation(prog, "uMVP");

        prog.uUseProcedural = gl.getUniformLocation(prog, "uUseProcedural");

        prog.texture = gl.createTexture();
        const image = new Image();
        image.onload = function () {
            gl.bindTexture(gl.TEXTURE_2D, prog.texture);
            gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
            
            gl.generateMipmap(gl.TEXTURE_2D);

            render();
        };
        image.src = "textures_universe.png"; 

    }

    function initModel() {
        model = {};
        model.geometry = torus; 
        model.geometry.createVertexData();
        

        // Position VBO
        model.vboPos = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, model.vboPos);
        gl.bufferData(gl.ARRAY_BUFFER, model.geometry.vertices, gl.STATIC_DRAW);

        // Normal VBO
        model.vboNormal = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, model.vboNormal);
        gl.bufferData(gl.ARRAY_BUFFER, model.geometry.normals, gl.STATIC_DRAW);

        // TexCoord VBO
        model.vboTexCoord = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, model.vboTexCoord);
        gl.bufferData(gl.ARRAY_BUFFER, model.geometry.texCoords, gl.STATIC_DRAW);

        // Index Buffer
        model.iboTris = gl.createBuffer();
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, model.iboTris);
        gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, model.geometry.indicesTris, gl.STATIC_DRAW);
        model.iboTris.numberOfElements = model.geometry.indicesTris.length;
    }

    function initEventHandler() {
    var deltaRotate = Math.PI / 64;
    var deltaTranslate = 0.13;

    if (canvas && typeof canvas.tabIndex === "number") {
        canvas.tabIndex = 1;
        canvas.addEventListener('click', function() { canvas.focus(); });
    }

    window.addEventListener('keydown', function(evt) {
        var k = (evt.key || "").toLowerCase();
        
        switch(k) {
            case 'arrowright':
                camera.zAngle += deltaRotate;
                break;
            case 'arrowleft':
                camera.zAngle -= deltaRotate;
                break;
            case 'arrowup':
                if (camera.orbitMode) {
                    camera.distance = Math.max(0.1, camera.distance - 0.1);
                } else {
                    camera.fovy = Math.max(5 * Math.PI/180, camera.fovy - 5 * Math.PI/180);
                }
                break;
            case 'arrowdown':
                if (camera.orbitMode) {
                    camera.distance += 0.1;
                } else {
                    camera.fovy += 5 * Math.PI/180;
                }
                break;
        }

        switch(k) {
            case 'w': camera.eye[1] += deltaTranslate; break;
            case 's': camera.eye[1] -= deltaTranslate; break;
            case 'a': camera.eye[0] -= deltaTranslate; break;
            case 'd': camera.eye[0] += deltaTranslate; break;
            case 'q': camera.eye[2] += deltaTranslate; break;
            case 'e': camera.eye[2] -= deltaTranslate; break;
        }

        render();
    }, false);
    document.getElementById("toggleTexture").onclick = function () {
    useProceduralTexture = !useProceduralTexture;

    this.innerText = useProceduralTexture
        ? "Bildtextur EIN"
        : "Prozedurale Textur EIN";

    render();
}}

    function render() {
        gl.viewport(0, 0, gl.viewportWidth, gl.viewportHeight);
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

        var mvMatrix = mat4.create();
        mat4.lookAt(mvMatrix, camera.eye, camera.center, camera.up);

        var pMatrix = mat4.create();
        mat4.perspective(pMatrix, camera.fovy, gl.viewportWidth / gl.viewportHeight, 0.1, 100);
        var mvpMatrix = mat4.create();
        mat4.multiply(mvpMatrix, pMatrix, mvMatrix);
        gl.uniformMatrix4fv(prog.uMVP, false, mvpMatrix);

        gl.uniform1i(prog.uUseProcedural, useProceduralTexture ? 1 : 0);

        draw(model);
    }

    function draw(model) {
        // Position
        gl.bindBuffer(gl.ARRAY_BUFFER, model.vboPos);
        var posLoc = gl.getAttribLocation(prog, "aPosition");
        gl.vertexAttribPointer(posLoc, 3, gl.FLOAT, false, 0, 0);
        gl.enableVertexAttribArray(posLoc);

        // TexCoord
        gl.bindBuffer(gl.ARRAY_BUFFER, model.vboTexCoord);
        gl.vertexAttribPointer(prog.aTexCoord, 2, gl.FLOAT, false, 0, 0);
        gl.enableVertexAttribArray(prog.aTexCoord);

        // Texture aktivieren
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, prog.texture);
        gl.uniform1i(gl.getUniformLocation(prog, "uTexture"), 0);

        // Draw
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, model.iboTris);
        gl.drawElements(gl.TRIANGLES, model.iboTris.numberOfElements, gl.UNSIGNED_SHORT, 0);
    }

    return {
        start: start
    };

}());
