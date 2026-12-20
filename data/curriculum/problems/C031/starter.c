#include <stdio.h>

int main()
{
    int a = 2, b = 1;

    switch (a)
    {
        case 1: printf("one\n");
        case 2: printf("two\n");
        case 3: printf("three\n"); break;
        default: printf("other\n");
    }

    switch (a)
    {
        case 2:
            switch (b)
            {
                case 1: printf("inner one\n"); break;
                case 2: printf("inner two\n"); break;
            }
            printf("after inner\n");
        case 4:
            printf("four\n");
            break;
        default:
            printf("none\n");
    }
    printf("done\n");
    return 0;
}
