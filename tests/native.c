#include "homeai.h"
#include <assert.h>
#include <string.h>
#include <stdio.h>
int main(void){assert(home_model_valid());float l[27];assert(home_logits("washer status running yes zz ",l));assert(!home_logits("!",l));const char* c[]={"toiy","chugj ta"};char out[32];assert(home_generate("washer status running yes zz ",c,2,out,sizeof(out)));assert(!strcmp(out,c[0])||!strcmp(out,c[1]));puts("PASS portable C model + finite grammar");return 0;}
